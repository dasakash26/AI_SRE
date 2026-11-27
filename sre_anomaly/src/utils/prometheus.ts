import { promises as fs } from "node:fs";
import prisma from "../../lib/db";
import * as path from "node:path";
import { probeTarget } from "./probe-target";

const TARGETS_FILE =
  process.env.PROMETHEUS_TARGETS_FILE || "/etc/prometheus/targets/targets.json";
const PROMETHEUS_URL = process.env.PROMETHEUS_URL || "http://prometheus:9090";


let targetWrite = Promise.resolve();

export function updatePrometheusTargets() {
  targetWrite = targetWrite.then(async () => {
    const services = await prisma.service.findMany({
      select: { url_server: true, id: true, userId: true },
    });

    const targets = services.flatMap((service) => {
      const target = probeTarget(service.url_server);
      return target ? [{
        targets: [target],
        labels: { user_id: service.userId, service_id: service.id },
      }] : [];
    });

    const temporaryFile = `${TARGETS_FILE}.tmp`;
    await fs.mkdir(path.dirname(TARGETS_FILE), { recursive: true });
    await fs.writeFile(temporaryFile, JSON.stringify(targets, null, 2));
    await fs.rename(temporaryFile, TARGETS_FILE);
    if (targets.length < services.length) {
      console.warn(`[Prometheus] Skipped ${services.length - targets.length} unapproved service URLs.`);
    }
  }).catch((error) => console.error("[Prometheus] Failed to publish probe targets:", error));

  return targetWrite;
}

export interface PrometheusResult {
  metric: Record<string, string>;
  values: [number, string][];
}

export interface PrometheusQueryResponse {
  status: string;
  data: { resultType: string; result: PrometheusResult[] };
}

export async function fetchPrometheusMetrics(
  serviceId: string,
  metricName:
    | "probe_duration_seconds"
    | "probe_success"
    | "probe_http_status_code"
    | "probe_http_ssl"
    | "probe_http_content_length",
  windowSeconds = 600,
  stepSeconds = 15,
): Promise<[number, number][]> {
  const end = Math.floor(Date.now() / 1000);
  const start = end - windowSeconds;
  const step = stepSeconds;

  const query = `${metricName}{service_id="${serviceId}"}`;
  const url = new URL(`${PROMETHEUS_URL}/api/v1/query_range`);
  url.searchParams.set("query", query);
  url.searchParams.set("start", start.toString());
  url.searchParams.set("end", end.toString());
  url.searchParams.set("step", step.toString());

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });

    if (!response.ok)
      throw new Error(`Prometheus responded with status ${response.status}`);
    const data = (await response.json()) as PrometheusQueryResponse;
    if (data.status !== "success") throw new Error("Prometheus query failed");
    if (!data.data.result?.length) return [];

    const rawValues = data.data.result[0]!.values;
    return rawValues.map(
      ([ts, val]) => [ts, parseFloat(val)] as [number, number],
    );
  } catch (error) {
    console.error(
      `[Prometheus] Error fetching ${metricName} for service ${serviceId}:`,
      error,
    );
    return [];
  }
}

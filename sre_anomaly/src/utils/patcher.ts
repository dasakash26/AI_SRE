import prisma from "../../lib/db";

export async function requestPatch(incidentId: string) {
  const patcherUrl = process.env.PATCHER_URL ?? "http://localhost:4000";

  try {
    const response = await fetch(`${patcherUrl}/trigger`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.PATCHER_SECRET ?? ""}`,
      },
      body: JSON.stringify({ incidentId }),
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  } catch (error) {
    console.error("[Patcher] Trigger failed for", incidentId, error);
    await prisma.incident.updateMany({
      where: { id: incidentId, patchStatus: "PENDING" },
      data: { patchStatus: "FAILED" },
    });
  }
}

import { requestPatch } from "../utils/patcher";
import prisma from "../../lib/db";
import type { Prisma } from "../lib/prisma-client";

export class IncidentService {
  static async getIncidentsByServiceId(serviceId: string, userId: string) {
    return prisma.incident.findMany({
      where: { serviceId, service: { userId } },
      include: { service: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  static async getAllIncidentsByUserId(userId: string) {
    return prisma.incident.findMany({
      where: { service: { userId } },
      include: { service: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  static async createIncident(
    userId: string,
    data: {
      serviceId: string;
      title: string;
      description?: string;
      type?: string;
      severity?: string;
      details?: Prisma.InputJsonObject;
    }
  ) {
    const service = await prisma.service.findFirst({
      where: { id: data.serviceId, userId },
    });
    if (!service) return null;

    const incident = await prisma.incident.create({
      data: {
        serviceId: data.serviceId,
        title: data.title,
        description: data.description,
        type: data.type ?? "manual",
        severity: data.severity ?? "MEDIUM",
        details: data.details ?? {},
        patchStatus: "PENDING",
      },
    });

    await requestPatch(incident.id);

    return prisma.incident.findUnique({
      where: { id: incident.id },
      include: { service: { select: { name: true } } },
    });
  }
}

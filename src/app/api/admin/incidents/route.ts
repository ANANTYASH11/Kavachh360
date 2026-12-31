import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { IncidentStatus, IncidentType, Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const createIncidentSchema = z.object({
  equipmentItemId: z.string().min(1),
  type: z.nativeEnum(IncidentType),
  description: z.string().trim().min(5).max(1000),
  estimatedCost: z.coerce.number().int().min(0).default(0),
});

const patchIncidentSchema = z.object({
  id: z.string().min(1),
  status: z.nativeEnum(IncidentStatus),
});

export async function GET() {
  const { errorResponse } = await requireAuth([Role.OWNER, Role.STAFF, Role.TECHNICIAN]);
  if (errorResponse) return errorResponse;

  const [incidents, items] = await Promise.all([
    prisma.damageTheftReport.findMany({
      orderBy: { reportedAt: "desc" },
      include: {
        equipmentItem: { include: { model: true } },
        site: { select: { name: true } },
        reportedBy: { select: { name: true } },
      },
    }),
    prisma.equipmentItem.findMany({
      include: { model: true },
      orderBy: { serialNumber: "asc" },
    }),
  ]);

  return NextResponse.json({ incidents, items });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF, Role.TECHNICIAN]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = createIncidentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid incident report." }, { status: 400 });
  }

  const item = await prisma.equipmentItem.findUnique({
    where: { id: parsed.data.equipmentItemId },
  });
  if (!item) {
    return NextResponse.json({ error: "Equipment item not found." }, { status: 404 });
  }

  const incident = await prisma.damageTheftReport.create({
    data: {
      equipmentItemId: item.id,
      siteId: item.currentSiteId,
      type: parsed.data.type,
      description: parsed.data.description,
      estimatedCost: parsed.data.estimatedCost,
      reportedById: user.id,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "INCIDENT_REPORTED",
    entityType: "DamageTheftReport",
    entityId: incident.id,
    metadata: { type: incident.type, serialNumber: item.serialNumber },
  });

  return NextResponse.json({ incident }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = patchIncidentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid incident update." }, { status: 400 });
  }

  const incident = await prisma.damageTheftReport.update({
    where: { id: parsed.data.id },
    data: {
      status: parsed.data.status,
      resolvedAt:
        parsed.data.status === IncidentStatus.RESOLVED ? new Date() : undefined,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "INCIDENT_UPDATED",
    entityType: "DamageTheftReport",
    entityId: incident.id,
    metadata: { status: incident.status },
  });

  return NextResponse.json({ incident });
}

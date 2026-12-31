import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { EquipmentCondition, EquipmentStatus, Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const createItemSchema = z.object({
  modelId: z.string().min(1),
  serialNumber: z.string().trim().min(3).max(80),
  assetTag: z.string().trim().min(3).max(40),
  condition: z.nativeEnum(EquipmentCondition).default(EquipmentCondition.EXCELLENT),
  warehouseLocation: z.string().trim().min(2).max(120).default("Peenya Main Yard"),
  notes: z.string().trim().max(500).optional(),
});

const patchItemSchema = z.object({
  id: z.string().min(1),
  status: z.nativeEnum(EquipmentStatus).optional(),
  condition: z.nativeEnum(EquipmentCondition).optional(),
  warehouseLocation: z.string().trim().min(2).max(120).optional(),
  notes: z.string().trim().max(500).optional(),
});

export async function GET() {
  const { errorResponse } = await requireAuth([Role.OWNER, Role.STAFF, Role.TECHNICIAN]);
  if (errorResponse) return errorResponse;

  const [items, models] = await Promise.all([
    prisma.equipmentItem.findMany({
      include: { model: true, currentSite: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.equipmentModel.findMany({ include: { service: true } }),
  ]);

  return NextResponse.json({ items, models });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = createItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid inventory item." },
      { status: 400 }
    );
  }

  const created = await prisma.equipmentItem.create({
    data: {
      modelId: parsed.data.modelId,
      serialNumber: parsed.data.serialNumber,
      assetTag: parsed.data.assetTag,
      condition: parsed.data.condition,
      warehouseLocation: parsed.data.warehouseLocation,
      notes: parsed.data.notes ?? null,
    },
    include: { model: true },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "EQUIPMENT_ADDED",
    entityType: "EquipmentItem",
    entityId: created.id,
    metadata: { serialNumber: created.serialNumber, assetTag: created.assetTag },
  });

  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF, Role.TECHNICIAN]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = patchItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;
  const updated = await prisma.equipmentItem.update({
    where: { id },
    data: updates,
  });

  await recordAuditLog({
    actorId: user.id,
    action: "EQUIPMENT_UPDATED",
    entityType: "EquipmentItem",
    entityId: updated.id,
    metadata: updates,
  });

  return NextResponse.json({ item: updated });
}

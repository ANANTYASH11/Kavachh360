import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const serviceCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, numbers, and hyphens."),
  name: z.string().trim().min(2).max(120),
  category: z.enum([
    "CCTV",
    "CONNECTIVITY",
    "SOLAR_POLE",
    "ALARM",
    "ACCESS_CONTROL",
    "SERVICE",
  ]),
  shortDesc: z.string().trim().min(10).max(240),
  description: z.string().trim().min(10).max(2000),
  unitLabel: z.string().trim().min(2).max(40).default("unit / month"),
  baseMonthlyRate: z.coerce.number().int().min(0),
  setupFee: z.coerce.number().int().min(0).default(0),
  depositAmount: z.coerce.number().int().min(0).default(0),
  imageUrl: z.string().trim().max(400).nullable().optional(),
  specsJson: z.record(z.string(), z.string()).optional(),
  boxContentsJson: z.array(z.string()).optional(),
  durationDiscountsJson: z.record(z.string(), z.number()).optional(),
  termsSummary: z.string().trim().max(500).nullable().optional(),
  modelUrl: z.string().trim().max(300).nullable().optional(),
  cameraFovDeg: z.coerce.number().int().min(10).max(360).nullable().optional(),
  cameraRangeMeters: z.coerce.number().min(1).max(300).nullable().optional(),
  wifiRangeMeters: z.coerce.number().min(1).max(500).nullable().optional(),
});

const servicePatchSchema = z.object({
  id: z.string().min(1),
  baseMonthlyRate: z.coerce.number().int().min(0).optional(),
  setupFee: z.coerce.number().int().min(0).optional(),
  depositAmount: z.coerce.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
  shortDesc: z.string().trim().min(5).max(240).optional(),
  imageUrl: z.string().trim().max(400).nullable().optional(),
  termsSummary: z.string().trim().max(500).nullable().optional(),
  modelUrl: z.string().trim().max(300).nullable().optional(),
});

export async function GET() {
  const { errorResponse } = await requireAuth([Role.OWNER, Role.STAFF, Role.TECHNICIAN]);
  if (errorResponse) return errorResponse;

  const services = await prisma.service.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ services });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = serviceCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid service input." },
      { status: 400 }
    );
  }

  const existing = await prisma.service.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) {
    return NextResponse.json({ error: "A service with this slug already exists." }, { status: 409 });
  }

  const count = await prisma.service.count();
  const created = await prisma.service.create({
    data: {
      ...parsed.data,
      sortOrder: count + 1,
      specsJson: parsed.data.specsJson ?? {},
      boxContentsJson: parsed.data.boxContentsJson ?? [],
      durationDiscountsJson: parsed.data.durationDiscountsJson ?? {},
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "SERVICE_CREATED",
    entityType: "Service",
    entityId: created.id,
    metadata: { slug: created.slug, baseMonthlyRate: created.baseMonthlyRate },
  });

  return NextResponse.json({ service: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = servicePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;
  const updated = await prisma.service.update({
    where: { id },
    data: updates,
  });

  await recordAuditLog({
    actorId: user.id,
    action: "SERVICE_UPDATED",
    entityType: "Service",
    entityId: updated.id,
    metadata: updates,
  });

  return NextResponse.json({ service: updated });
}

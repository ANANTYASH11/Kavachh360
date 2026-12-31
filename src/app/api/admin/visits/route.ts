import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Role, VisitStatus, VisitType } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const createVisitSchema = z.object({
  bookingId: z.string().min(1),
  siteId: z.string().min(1),
  technicianId: z.string().min(1),
  visitType: z.nativeEnum(VisitType),
  scheduledAt: z.string().min(10),
  notes: z.string().max(1000).optional(),
});

const patchVisitSchema = z.object({
  id: z.string().min(1),
  status: z.nativeEnum(VisitStatus),
  notes: z.string().max(1000).optional(),
});

export async function GET() {
  const { errorResponse } = await requireAuth([Role.OWNER, Role.STAFF, Role.TECHNICIAN]);
  if (errorResponse) return errorResponse;

  const [visits, technicians, bookings] = await Promise.all([
    prisma.technicianVisit.findMany({
      orderBy: { scheduledAt: "desc" },
      include: {
        site: { select: { name: true, city: true } },
        technician: { select: { name: true } },
        booking: { select: { bookingNumber: true } },
      },
    }),
    prisma.user.findMany({
      where: { role: { in: [Role.TECHNICIAN, Role.STAFF] }, isActive: true },
      select: { id: true, name: true, role: true },
    }),
    prisma.booking.findMany({
      select: { id: true, bookingNumber: true, siteId: true, site: { select: { name: true } } },
    }),
  ]);

  return NextResponse.json({ visits, technicians, bookings });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = createVisitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid visit details." }, { status: 400 });
  }

  const visit = await prisma.technicianVisit.create({
    data: {
      bookingId: parsed.data.bookingId,
      siteId: parsed.data.siteId,
      technicianId: parsed.data.technicianId,
      visitType: parsed.data.visitType,
      scheduledAt: new Date(parsed.data.scheduledAt),
      notes: parsed.data.notes ?? null,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "VISIT_SCHEDULED",
    entityType: "TechnicianVisit",
    entityId: visit.id,
    metadata: { visitType: visit.visitType },
  });

  return NextResponse.json({ visit }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF, Role.TECHNICIAN]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = patchVisitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid visit update." }, { status: 400 });
  }

  const visit = await prisma.technicianVisit.update({
    where: { id: parsed.data.id },
    data: {
      status: parsed.data.status,
      completedAt: parsed.data.status === VisitStatus.COMPLETED ? new Date() : undefined,
      notes: parsed.data.notes,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "VISIT_UPDATED",
    entityType: "TechnicianVisit",
    entityId: visit.id,
    metadata: { status: visit.status },
  });

  return NextResponse.json({ visit });
}

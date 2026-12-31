import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  BookingStatus,
  DepositStatus,
  EquipmentStatus,
  Role,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const createBookingSchema = z.object({
  customerId: z.string().min(1),
  siteId: z.string().min(1),
  startDate: z.string().min(8),
  endDate: z.string().min(8),
  monthlyRate: z.coerce.number().int().min(0),
  depositAmount: z.coerce.number().int().min(0),
  notes: z.string().max(1000).optional(),
});

const assignEquipmentSchema = z.object({
  action: z.literal("ASSIGN_EQUIPMENT"),
  bookingId: z.string().min(1),
  equipmentItemId: z.string().min(1),
});

const returnEquipmentSchema = z.object({
  action: z.literal("RETURN_EQUIPMENT"),
  allocationId: z.string().min(1),
});

const statusPatchSchema = z.object({
  action: z.literal("UPDATE_STATUS"),
  bookingId: z.string().min(1),
  status: z.nativeEnum(BookingStatus),
});

export async function GET() {
  const { errorResponse } = await requireAuth([Role.OWNER, Role.STAFF, Role.TECHNICIAN]);
  if (errorResponse) return errorResponse;

  const [bookings, customers, sites, availableItems] = await Promise.all([
    prisma.booking.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { id: true, companyName: true } },
        site: { select: { id: true, name: true, city: true } },
        equipmentAllocations: {
          include: { equipmentItem: { include: { model: true } } },
        },
      },
    }),
    prisma.customerProfile.findMany({ select: { id: true, companyName: true } }),
    prisma.site.findMany({ select: { id: true, customerId: true, name: true } }),
    prisma.equipmentItem.findMany({
      where: { status: { in: [EquipmentStatus.AVAILABLE, EquipmentStatus.RESERVED] } },
      include: { model: true },
    }),
  ]);

  return NextResponse.json({ bookings, customers, sites, availableItems });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid booking details." }, { status: 400 });
  }

  const d = parsed.data;
  const start = new Date(d.startDate);
  const end = new Date(d.endDate);
  if (end < start) {
    return NextResponse.json(
      { error: "End date must be on or after start date." },
      { status: 400 }
    );
  }

  const count = await prisma.booking.count();
  const bookingNumber = `BK-2026-${String(count + 1).padStart(4, "0")}`;

  const booking = await prisma.$transaction(async (tx) => {
    const created = await tx.booking.create({
      data: {
        bookingNumber,
        customerId: d.customerId,
        siteId: d.siteId,
        startDate: start,
        endDate: end,
        monthlyRate: d.monthlyRate,
        depositAmount: d.depositAmount,
        notes: d.notes ?? null,
        status: BookingStatus.CONFIRMED,
      },
    });

    await tx.securityDeposit.create({
      data: {
        bookingId: created.id,
        customerId: d.customerId,
        amountHeld: d.depositAmount,
        status: DepositStatus.HELD,
      },
    });

    return created;
  });

  await recordAuditLog({
    actorId: user.id,
    action: "BOOKING_CREATED",
    entityType: "Booking",
    entityId: booking.id,
    metadata: { bookingNumber: booking.bookingNumber },
  });

  return NextResponse.json({ booking }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF, Role.TECHNICIAN]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();

  if (body.action === "ASSIGN_EQUIPMENT") {
    const parsed = assignEquipmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid assignment payload." }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: parsed.data.bookingId },
    });
    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    try {
      const allocation = await prisma.$transaction(async (tx) => {
        const overlapping = await tx.bookingEquipment.findFirst({
          where: {
            equipmentItemId: parsed.data.equipmentItemId,
            returnedAt: null,
            startDate: { lte: booking.endDate },
            endDate: { gte: booking.startDate },
          },
        });
        if (overlapping) {
          throw new Error("OVERLAP_CONFLICT");
        }

        const alloc = await tx.bookingEquipment.create({
          data: {
            bookingId: booking.id,
            equipmentItemId: parsed.data.equipmentItemId,
            startDate: booking.startDate,
            endDate: booking.endDate,
          },
        });

        await tx.equipmentItem.update({
          where: { id: parsed.data.equipmentItemId },
          data: {
            status: EquipmentStatus.DEPLOYED,
            currentSiteId: booking.siteId,
          },
        });

        return alloc;
      });

      await recordAuditLog({
        actorId: user.id,
        action: "EQUIPMENT_ASSIGNED",
        entityType: "BookingEquipment",
        entityId: allocation.id,
        metadata: {
          bookingId: booking.id,
          equipmentItemId: parsed.data.equipmentItemId,
        },
      });

      return NextResponse.json({ allocation });
    } catch (err: any) {
      if (err?.message === "OVERLAP_CONFLICT" || err?.code === "23P01") {
        return NextResponse.json(
          { error: "This device is already booked for overlapping dates." },
          { status: 409 }
        );
      }
      throw err;
    }
  }

  if (body.action === "RETURN_EQUIPMENT") {
    const parsed = returnEquipmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid return payload." }, { status: 400 });
    }

    const alloc = await prisma.$transaction(async (tx) => {
      const updated = await tx.bookingEquipment.update({
        where: { id: parsed.data.allocationId },
        data: { returnedAt: new Date() },
      });
      await tx.equipmentItem.update({
        where: { id: updated.equipmentItemId },
        data: { status: EquipmentStatus.AVAILABLE, currentSiteId: null },
      });
      return updated;
    });

    await recordAuditLog({
      actorId: user.id,
      action: "EQUIPMENT_RETURNED",
      entityType: "BookingEquipment",
      entityId: alloc.id,
    });

    return NextResponse.json({ allocation: alloc });
  }

  const parsed = statusPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid booking status update." }, { status: 400 });
  }

  const updated = await prisma.booking.update({
    where: { id: parsed.data.bookingId },
    data: { status: parsed.data.status },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "BOOKING_STATUS_UPDATED",
    entityType: "Booking",
    entityId: updated.id,
    metadata: { status: updated.status },
  });

  return NextResponse.json({ booking: updated });
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { BookingStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { sendCustomerNotification } from "@/lib/notifications";

const requestSchema = z.object({
  bookingId: z.string().min(1),
  action: z.enum(["REQUEST_EXTENSION", "REQUEST_PICKUP", "SET_INSTALLATION_SLOT"]),
  installationSlot: z.string().trim().min(3).max(80).optional(),
  notes: z.string().trim().max(400).optional(),
});

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse!;
  if (!user.customerProfile) {
    return NextResponse.json({ error: "Customer profile not found." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const booking = await prisma.booking.findFirst({
    where: {
      id: parsed.data.bookingId,
      customerId: user.customerProfile.id,
    },
  });
  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  if (parsed.data.action === "SET_INSTALLATION_SLOT") {
    if (!parsed.data.installationSlot) {
      return NextResponse.json({ error: "Select an installation slot." }, { status: 400 });
    }
    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: { installationSlot: parsed.data.installationSlot },
    });

    await sendCustomerNotification({
      channel: user.phone ? "WHATSAPP" : "EMAIL",
      recipient: user.phone || user.email,
      subject: `Installation slot updated for ${booking.bookingNumber}`,
      message: `Your installation slot for ${booking.bookingNumber} is set to ${parsed.data.installationSlot}.`,
      bookingId: booking.id,
    });

    await recordAuditLog({
      actorId: user.id,
      action: "SET_INSTALLATION_SLOT",
      entityType: "Booking",
      entityId: updated.id,
      metadata: { installationSlot: parsed.data.installationSlot },
    });

    return NextResponse.json({ booking: updated });
  }

  const nextStatus =
    parsed.data.action === "REQUEST_EXTENSION"
      ? BookingStatus.EXTENSION_REQUESTED
      : BookingStatus.PICKUP_REQUESTED;

  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: {
      status: nextStatus,
      notes: parsed.data.notes
        ? `${booking.notes ? booking.notes + "\n" : ""}[Customer] ${parsed.data.notes}`
        : booking.notes,
    },
  });

  await sendCustomerNotification({
    channel: user.phone ? "WHATSAPP" : "EMAIL",
    recipient: user.phone || user.email,
    subject: `${booking.bookingNumber} status update`,
    message:
      parsed.data.action === "REQUEST_EXTENSION"
        ? `Extension request received for ${booking.bookingNumber}. Dispatch will confirm updated dates.`
        : `Return pickup request received for ${booking.bookingNumber}. Technician will coordinate pickup.`,
    bookingId: booking.id,
  });

  await recordAuditLog({
    actorId: user.id,
    action: parsed.data.action,
    entityType: "Booking",
    entityId: updated.id,
    metadata: { status: nextStatus },
  });

  return NextResponse.json({ booking: updated });
}

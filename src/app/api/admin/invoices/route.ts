import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DepositStatus, InvoiceStatus, Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const createInvoiceSchema = z.object({
  bookingId: z.string().min(1),
  subtotal: z.coerce.number().int().min(1),
  dueDate: z.string().min(8),
});

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("UPDATE_INVOICE"),
    id: z.string().min(1),
    status: z.nativeEnum(InvoiceStatus),
  }),
  z.object({
    action: z.literal("UPDATE_DEPOSIT"),
    id: z.string().min(1),
    status: z.nativeEnum(DepositStatus),
    amountRefunded: z.coerce.number().int().min(0).optional(),
    deductionReason: z.string().max(300).optional(),
  }),
]);

export async function GET() {
  const { errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse) return errorResponse;

  const [invoices, deposits, bookings] = await Promise.all([
    prisma.invoice.findMany({
      orderBy: { issueDate: "desc" },
      include: {
        customer: { select: { companyName: true } },
        booking: { select: { bookingNumber: true } },
      },
    }),
    prisma.securityDeposit.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { companyName: true } },
        booking: { select: { bookingNumber: true } },
      },
    }),
    prisma.booking.findMany({
      select: { id: true, bookingNumber: true, customerId: true, monthlyRate: true },
    }),
  ]);

  return NextResponse.json({ invoices, deposits, bookings });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = createInvoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid invoice input." }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({
    where: { id: parsed.data.bookingId },
  });
  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const gstAmount = Math.round(parsed.data.subtotal * 0.18);
  const totalAmount = parsed.data.subtotal + gstAmount;
  const count = await prisma.invoice.count();
  const invoiceNumber = `INV-2026-${String(count + 1).padStart(4, "0")}`;

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber,
      bookingId: booking.id,
      customerId: booking.customerId,
      issueDate: new Date(),
      dueDate: new Date(parsed.data.dueDate),
      subtotal: parsed.data.subtotal,
      gstAmount,
      totalAmount,
      status: InvoiceStatus.ISSUED,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "INVOICE_ISSUED",
    entityType: "Invoice",
    entityId: invoice.id,
    metadata: { invoiceNumber, totalAmount },
  });

  return NextResponse.json({ invoice }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid billing update." }, { status: 400 });
  }

  if (parsed.data.action === "UPDATE_INVOICE") {
    const existing = await prisma.invoice.findUnique({ where: { id: parsed.data.id } });
    if (!existing) return NextResponse.json({ error: "Not found." }, { status: 404 });

    const updated = await prisma.invoice.update({
      where: { id: parsed.data.id },
      data: {
        status: parsed.data.status,
        paidAmount:
          parsed.data.status === InvoiceStatus.PAID ? existing.totalAmount : undefined,
      },
    });
    await recordAuditLog({
      actorId: user.id,
      action: "INVOICE_STATUS_UPDATED",
      entityType: "Invoice",
      entityId: updated.id,
      metadata: { status: updated.status },
    });
    return NextResponse.json({ invoice: updated });
  }

  const deposit = await prisma.securityDeposit.update({
    where: { id: parsed.data.id },
    data: {
      status: parsed.data.status,
      amountRefunded: parsed.data.amountRefunded,
      deductionReason: parsed.data.deductionReason,
      refundedAt:
        parsed.data.status === DepositStatus.REFUNDED ||
        parsed.data.status === DepositStatus.PARTIALLY_REFUNDED
          ? new Date()
          : undefined,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "DEPOSIT_UPDATED",
    entityType: "SecurityDeposit",
    entityId: deposit.id,
    metadata: { status: deposit.status },
  });

  return NextResponse.json({ deposit });
}

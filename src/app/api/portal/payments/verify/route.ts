import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { BookingStatus, InvoiceStatus, PaymentStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import { recordAuditLog } from "@/lib/audit";

const verifySchema = z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse!;
  if (!user.customerProfile) {
    return NextResponse.json({ error: "Customer profile not found." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment verification payload." }, { status: 400 });
  }

  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;
  if (!verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
    return NextResponse.json({ error: "Invalid payment signature." }, { status: 400 });
  }

  const payment = await prisma.payment.findFirst({
    where: {
      razorpayOrderId,
      customerId: user.customerProfile.id,
    },
  });
  if (!payment) {
    return NextResponse.json({ error: "Payment order not found." }, { status: 404 });
  }

  if (payment.status === PaymentStatus.CAPTURED) {
    return NextResponse.json({ ok: true, payment });
  }

  await prisma.$transaction(async (tx) => {
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: PaymentStatus.CAPTURED } },
      data: {
        status: PaymentStatus.CAPTURED,
        razorpayPaymentId,
        razorpaySignature,
        paidAt: new Date(),
      },
    });
    if (updated.count === 0) return;

    if (payment.invoiceId) {
      const inv = await tx.invoice.findUnique({ where: { id: payment.invoiceId } });
      if (inv) {
        const newPaid = inv.paidAmount + payment.amount;
        await tx.invoice.update({
          where: { id: inv.id },
          data: {
            paidAmount: newPaid,
            status:
              newPaid >= inv.totalAmount
                ? InvoiceStatus.PAID
                : InvoiceStatus.PARTIAL,
          },
        });
      }
    }

    await tx.booking.updateMany({
      where: { id: payment.bookingId, status: BookingStatus.PENDING_DEPOSIT },
      data: {
        status: BookingStatus.CONFIRMED,
        trackingStage: "CONFIRMED",
      },
    });
  });

  await recordAuditLog({
    actorId: user.id,
    action: "PAYMENT_CAPTURED",
    entityType: "Payment",
    entityId: payment.id,
    metadata: { amount: payment.amount, razorpayPaymentId },
  });

  return NextResponse.json({ ok: true });
}

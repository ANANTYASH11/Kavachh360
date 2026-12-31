import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DepositStatus, PaymentStatus, PaymentType, Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { isRazorpayLiveConfigured } from "@/lib/razorpay";
import { recordAuditLog } from "@/lib/audit";

const refundSchema = z.object({
  depositId: z.string().min(1),
  amountInr: z.coerce.number().int().min(1),
  reason: z.string().trim().max(300).optional(),
});

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = refundSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid refund payload." }, { status: 400 });
  }

  const deposit = await prisma.securityDeposit.findUnique({
    where: { id: parsed.data.depositId },
    include: {
      booking: {
        include: {
          payments: {
            where: { status: PaymentStatus.CAPTURED },
            orderBy: { paidAt: "desc" },
            take: 1,
          },
        },
      },
    },
  });

  if (!deposit) {
    return NextResponse.json({ error: "Deposit not found." }, { status: 404 });
  }

  const remainingRefundable = deposit.amountHeld - deposit.amountRefunded;
  if (parsed.data.amountInr > remainingRefundable) {
    return NextResponse.json(
      { error: `Maximum refundable deposit is ₹${remainingRefundable}.` },
      { status: 400 }
    );
  }

  const capturedPayment = deposit.booking.payments[0];
  let razorpayRefundId = `rfnd_test_${Date.now()}`;

  if (isRazorpayLiveConfigured() && capturedPayment?.razorpayPaymentId) {
    const auth = Buffer.from(
      `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
    ).toString("base64");

    const res = await fetch(
      `https://api.razorpay.com/v1/payments/${capturedPayment.razorpayPaymentId}/refund`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: parsed.data.amountInr * 100,
          notes: { reason: parsed.data.reason || "Security deposit return" },
        }),
      }
    );
    if (res.ok) {
      const data = await res.json();
      razorpayRefundId = data.id || razorpayRefundId;
    }
  }

  const newRefunded = deposit.amountRefunded + parsed.data.amountInr;
  const newStatus =
    newRefunded >= deposit.amountHeld
      ? DepositStatus.REFUNDED
      : DepositStatus.PARTIALLY_REFUNDED;

  await prisma.$transaction([
    prisma.securityDeposit.update({
      where: { id: deposit.id },
      data: {
        amountRefunded: newRefunded,
        status: newStatus,
        deductionReason: parsed.data.reason || deposit.deductionReason,
        refundedAt: new Date(),
      },
    }),
    prisma.payment.create({
      data: {
        bookingId: deposit.bookingId,
        customerId: deposit.customerId,
        type: PaymentType.REFUND,
        status: PaymentStatus.REFUNDED,
        amount: parsed.data.amountInr,
        razorpayPaymentId: razorpayRefundId,
        paidAt: new Date(),
      },
    }),
  ]);

  await recordAuditLog({
    actorId: user.id,
    action: "DEPOSIT_REFUND_ISSUED",
    entityType: "SecurityDeposit",
    entityId: deposit.id,
    metadata: { amountInr: parsed.data.amountInr, razorpayRefundId },
  });

  return NextResponse.json({ ok: true, newStatus, newRefunded, razorpayRefundId });
}

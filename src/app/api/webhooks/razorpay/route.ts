import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { BookingStatus, InvoiceStatus, PaymentStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!secret || !signature) {
    return NextResponse.json({ error: "Missing webhook signature." }, { status: 400 });
  }

  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  if (
    signature.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  ) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  const event = JSON.parse(rawBody);

  if (event.event === "payment.captured") {
    const entity = event.payload?.payment?.entity;
    const orderId = entity?.order_id as string | undefined;
    const paymentId = entity?.id as string | undefined;

    if (orderId && paymentId) {
      const payment = await prisma.payment.findFirst({
        where: { razorpayOrderId: orderId },
      });
      if (payment && payment.status !== PaymentStatus.CAPTURED) {
        await prisma.$transaction(async (tx) => {
          const updated = await tx.payment.updateMany({
            where: { id: payment.id, status: { not: PaymentStatus.CAPTURED } },
            data: {
              status: PaymentStatus.CAPTURED,
              razorpayPaymentId: paymentId,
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
            data: { status: BookingStatus.CONFIRMED, trackingStage: "CONFIRMED" },
          });
        });

        await recordAuditLog({
          action: "RAZORPAY_WEBHOOK_CAPTURED",
          entityType: "Payment",
          entityId: payment.id,
          metadata: { paymentId },
        });
      }
    }
  } else if (event.event === "payment.failed") {
    const entity = event.payload?.payment?.entity;
    const orderId = entity?.order_id as string | undefined;
    if (orderId) {
      await prisma.payment.updateMany({
        where: { razorpayOrderId: orderId, status: PaymentStatus.PENDING },
        data: { status: PaymentStatus.FAILED },
      });
    }
  } else if (event.event === "refund.processed") {
    const entity = event.payload?.refund?.entity;
    const paymentId = entity?.payment_id as string | undefined;
    if (paymentId) {
      await prisma.payment.updateMany({
        where: { razorpayPaymentId: paymentId, status: PaymentStatus.CAPTURED },
        data: { status: PaymentStatus.REFUNDED },
      });
    }
  }

  return NextResponse.json({ received: true });
}

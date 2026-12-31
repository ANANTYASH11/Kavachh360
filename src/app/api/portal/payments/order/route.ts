import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PaymentStatus, PaymentType } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { isRazorpayLiveConfigured, signTestModePayment } from "@/lib/razorpay";

const orderSchema = z.object({
  invoiceId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse!;
  if (!user.customerProfile) {
    return NextResponse.json({ error: "Customer profile not found." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = orderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid invoice ID." }, { status: 400 });
  }

  const invoice = await prisma.invoice.findFirst({
    where: {
      id: parsed.data.invoiceId,
      customerId: user.customerProfile.id,
    },
  });
  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }

  const amountDue = Math.max(0, invoice.totalAmount - invoice.paidAmount);
  if (amountDue <= 0) {
    return NextResponse.json({ error: "Invoice is already paid." }, { status: 400 });
  }

  const amountPaise = amountDue * 100;

  // Duplicate-charge guard: reuse recent PENDING order for the same invoice & amount
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  const existingPending = await prisma.payment.findFirst({
    where: {
      invoiceId: invoice.id,
      customerId: user.customerProfile.id,
      status: PaymentStatus.PENDING,
      amount: amountDue,
      createdAt: { gte: tenMinutesAgo },
      razorpayOrderId: { not: null },
    },
    orderBy: { createdAt: "desc" },
  });

  if (existingPending?.razorpayOrderId) {
    const mode = existingPending.razorpayOrderId.startsWith("order_test_")
      ? "TEST_SIMULATOR"
      : "RAZORPAY";
    const testPaymentId =
      mode === "TEST_SIMULATOR" ? `pay_test_${Date.now()}` : undefined;
    const testSignature = testPaymentId
      ? signTestModePayment(existingPending.razorpayOrderId, testPaymentId)
      : undefined;

    return NextResponse.json({
      mode,
      keyId: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
      orderId: existingPending.razorpayOrderId,
      amountPaise,
      amountInr: amountDue,
      invoiceNumber: invoice.invoiceNumber,
      reusedOrder: true,
      testPaymentId,
      testSignature,
    });
  }

  let razorpayOrderId = `order_test_${Date.now()}`;
  let mode: "RAZORPAY" | "TEST_SIMULATOR" = "TEST_SIMULATOR";

  if (isRazorpayLiveConfigured()) {
    const auth = Buffer.from(
      `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
    ).toString("base64");

    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: invoice.invoiceNumber,
      }),
    });

    if (rzpRes.ok) {
      const rzpOrder = await rzpRes.json();
      razorpayOrderId = rzpOrder.id;
      mode = "RAZORPAY";
    }
  }

  await prisma.payment.create({
    data: {
      invoiceId: invoice.id,
      bookingId: invoice.bookingId,
      customerId: user.customerProfile.id,
      type: PaymentType.RENTAL,
      status: PaymentStatus.PENDING,
      amount: amountDue,
      razorpayOrderId,
    },
  });

  const testPaymentId =
    mode === "TEST_SIMULATOR" ? `pay_test_${Date.now()}` : undefined;
  const testSignature =
    testPaymentId ? signTestModePayment(razorpayOrderId, testPaymentId) : undefined;

  return NextResponse.json({
    mode,
    keyId: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
    orderId: razorpayOrderId,
    amountPaise,
    amountInr: amountDue,
    invoiceNumber: invoice.invoiceNumber,
    testPaymentId,
    testSignature,
  });
}

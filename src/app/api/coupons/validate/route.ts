import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const validateSchema = z.object({
  code: z.string().trim().min(2).max(40),
  monthlySubtotal: z.number().int().min(0),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = validateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a valid coupon code." }, { status: 400 });
    }

    const code = parsed.data.code.toUpperCase();
    const coupon = await prisma.coupon.findUnique({ where: { code } });

    if (!coupon || !coupon.isActive) {
      return NextResponse.json({ error: "Invalid or inactive coupon code." }, { status: 404 });
    }

    const now = new Date();
    if (now < coupon.validFrom || now > coupon.validUntil) {
      return NextResponse.json({ error: "This coupon has expired." }, { status: 400 });
    }

    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return NextResponse.json({ error: "Coupon usage limit reached." }, { status: 400 });
    }

    if (parsed.data.monthlySubtotal < coupon.minMonthlyOrder) {
      return NextResponse.json(
        {
          error: `Minimum monthly order of ₹${coupon.minMonthlyOrder.toLocaleString(
            "en-IN"
          )} required for ${coupon.code}.`,
        },
        { status: 400 }
      );
    }

    let discountAmount =
      coupon.discountType === "PERCENT"
        ? Math.round((parsed.data.monthlySubtotal * coupon.discountValue) / 100)
        : coupon.discountValue;

    if (coupon.maxDiscount !== null) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    }
    discountAmount = Math.min(discountAmount, parsed.data.monthlySubtotal);

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      description: coupon.description,
      discountAmount,
    });
  } catch (err) {
    console.error("Coupon validation error:", err);
    return NextResponse.json({ error: "Could not validate coupon." }, { status: 500 });
  }
}

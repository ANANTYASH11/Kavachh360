import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { createOtpChallenge, normalizeIndianPhone } from "@/lib/otp";
import { checkRateLimit } from "@/lib/rate-limit";

const requestSchema = z.object({
  phone: z.string().trim().min(10).max(20),
});

export async function POST(req: NextRequest) {
  const limited = checkRateLimit(req, "auth-otp-request", 8, 60_000);
  if (limited) return limited;

  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const phone = normalizeIndianPhone(parsed.data.phone);
    if (!/^\+?\d{10,15}$/.test(phone)) {
      return NextResponse.json(
        { error: "Please enter a valid mobile number." },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ phone }, { phone: parsed.data.phone.trim() }],
      },
      select: { id: true, role: true, isActive: true },
    });

    if (existingUser && !existingUser.isActive) {
      return NextResponse.json(
        { error: "This account is inactive. Contact support." },
        { status: 403 }
      );
    }

    if (existingUser && existingUser.role !== Role.CUSTOMER) {
      return NextResponse.json(
        { error: "Admin accounts must sign in with email, password, and 2-step verification." },
        { status: 403 }
      );
    }

    const challenge = await createOtpChallenge({
      target: phone,
      purpose: "LOGIN",
      userId: existingUser?.id,
    });

    return NextResponse.json({
      challengeId: challenge.challengeId,
      maskedTarget: challenge.maskedTarget,
      devOtpHint: challenge.devHint,
    });
  } catch (err) {
    console.error("OTP request error:", err);
    return NextResponse.json({ error: "Could not send OTP." }, { status: 500 });
  }
}

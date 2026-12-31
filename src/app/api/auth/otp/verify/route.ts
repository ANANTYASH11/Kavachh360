import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getDashboardPathForRole, setSessionCookie } from "@/lib/auth";
import { verifyOtpChallenge } from "@/lib/otp";
import { recordAuditLog } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";

const verifySchema = z.object({
  challengeId: z.string().min(1),
  code: z.string().trim().min(6).max(6),
  name: z.string().trim().min(2).max(100).optional(),
});

export async function POST(req: NextRequest) {
  const limited = checkRateLimit(req, "auth-otp-verify", 15, 60_000);
  if (limited) return limited;

  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter the 6-digit OTP code." },
        { status: 400 }
      );
    }

    const verified = await verifyOtpChallenge({
      challengeId: parsed.data.challengeId,
      code: parsed.data.code,
      purpose: "LOGIN",
    });

    if (!verified.ok) {
      return NextResponse.json({ error: verified.error }, { status: 401 });
    }

    const phone = verified.challenge.target;
    let user = verified.challenge.userId
      ? await prisma.user.findUnique({ where: { id: verified.challenge.userId } })
      : await prisma.user.findFirst({ where: { phone } });

    if (!user) {
      const placeholderHash = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);
      const safeDigits = phone.replace(/\D/g, "");
      user = await prisma.user.create({
        data: {
          email: `phone.${safeDigits}@otp.kavachh360.local`,
          phone,
          phoneVerifiedAt: new Date(),
          passwordHash: placeholderHash,
          name: parsed.data.name || `Customer ${safeDigits.slice(-4)}`,
          role: Role.CUSTOMER,
          dpdpConsentAt: new Date(),
          customerProfile: {
            create: {
              companyName: parsed.data.name || `Site Customer (${safeDigits.slice(-4)})`,
              billingAddress: "Pending site address",
              city: "Pending",
            },
          },
        },
      });
    } else if (!user.phoneVerifiedAt) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { phoneVerifiedAt: new Date() },
      });
    }

    if (!user.isActive) {
      return NextResponse.json({ error: "Account is inactive." }, { status: 403 });
    }

    await setSessionCookie(
      {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      {
        userAgent: req.headers.get("user-agent"),
        ipAddress: req.headers.get("x-forwarded-for"),
      }
    );

    await recordAuditLog({
      actorId: user.id,
      action: "USER_OTP_LOGIN",
      entityType: "User",
      entityId: user.id,
      ipAddress: req.headers.get("x-forwarded-for") ?? null,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      redirectTo: getDashboardPathForRole(user.role),
    });
  } catch (err) {
    console.error("OTP verify error:", err);
    return NextResponse.json({ error: "OTP verification failed." }, { status: 500 });
  }
}

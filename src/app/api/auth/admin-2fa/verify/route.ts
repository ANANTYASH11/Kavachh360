import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getDashboardPathForRole, setSessionCookie } from "@/lib/auth";
import { verifyOtpChallenge } from "@/lib/otp";
import { recordAuditLog } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";

const verifySchema = z.object({
  challengeId: z.string().min(1),
  code: z.string().trim().min(6).max(6),
});

export async function POST(req: NextRequest) {
  const limited = checkRateLimit(req, "auth-admin-2fa", 15, 60_000);
  if (limited) return limited;

  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter the 6-digit verification code." },
        { status: 400 }
      );
    }

    const res = await verifyOtpChallenge({
      challengeId: parsed.data.challengeId,
      code: parsed.data.code,
      purpose: "ADMIN_2FA",
    });

    if (!res.ok || !res.challenge.userId) {
      return NextResponse.json(
        { error: res.ok ? "Invalid user." : res.error },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: res.challenge.userId },
    });
    if (!user || !user.isActive) {
      return NextResponse.json({ error: "Account unavailable." }, { status: 401 });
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
      action: "ADMIN_2FA_LOGIN",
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
    console.error("Admin 2FA verify error:", err);
    return NextResponse.json({ error: "Verification failed." }, { status: 500 });
  }
}

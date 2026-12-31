import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getDashboardPathForRole, setSessionCookie } from "@/lib/auth";
import { createOtpChallenge } from "@/lib/otp";
import { recordAuditLog } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
  password: z.string().min(6),
});

const ADMIN_ROLES: Role[] = [Role.OWNER, Role.STAFF, Role.TECHNICIAN];

export async function POST(req: NextRequest) {
  const limited = checkRateLimit(req, "auth-login", 20, 60_000);
  if (limited) return limited;

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email and password." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // Two-step verification for Admin / Staff / Technician roles
    if (ADMIN_ROLES.includes(user.role)) {
      const target = user.phone || user.email;
      const challenge = await createOtpChallenge({
        target,
        purpose: "ADMIN_2FA",
        userId: user.id,
      });

      await recordAuditLog({
        actorId: user.id,
        action: "ADMIN_2FA_CHALLENGED",
        entityType: "User",
        entityId: user.id,
        ipAddress: req.headers.get("x-forwarded-for") ?? null,
      });

      return NextResponse.json({
        requiresTwoStep: true,
        challengeId: challenge.challengeId,
        maskedTarget: challenge.maskedTarget,
        devOtpHint: challenge.devHint,
      });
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
      action: "USER_LOGIN",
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
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}

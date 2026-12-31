import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";

const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  if (digits.length >= 10) return `+${digits}`;
  return raw.trim();
}

export function maskTarget(target: string): string {
  if (target.includes("@")) {
    const [user, domain] = target.split("@");
    const prefix = user.slice(0, 2);
    return `${prefix}***@${domain}`;
  }
  if (target.length > 4) {
    return `${"*".repeat(target.length - 4)}${target.slice(-4)}`;
  }
  return "***";
}

function hashOtpCode(code: string): string {
  const secret = process.env.AUTH_SECRET || "dev-fallback-secret-change-in-production";
  return crypto.createHmac("sha256", secret).update(code).digest("hex");
}

export async function createOtpChallenge(params: {
  target: string;
  purpose: "LOGIN" | "ADMIN_2FA" | "PHONE_VERIFY";
  userId?: string;
}) {
  const code = String(crypto.randomInt(100000, 999999));
  const codeHash = hashOtpCode(code);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  const challenge = await prisma.otpChallenge.create({
    data: {
      target: params.target,
      purpose: params.purpose,
      userId: params.userId ?? null,
      codeHash,
      expiresAt,
    },
  });

  // Optional external SMS/Email webhook dispatch when configured
  const webhookUrl = process.env.OTP_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target: params.target,
        purpose: params.purpose,
        code,
        expiresAt: expiresAt.toISOString(),
      }),
    }).catch((err) => {
      console.error("OTP webhook dispatch failed:", err);
    });
  }

  const devHint =
    process.env.NODE_ENV !== "production" && !webhookUrl ? code : undefined;

  return {
    challengeId: challenge.id,
    maskedTarget: maskTarget(params.target),
    expiresAt,
    devHint,
  };
}

export async function verifyOtpChallenge(params: {
  challengeId: string;
  code: string;
  purpose: "LOGIN" | "ADMIN_2FA" | "PHONE_VERIFY";
}) {
  const challenge = await prisma.otpChallenge.findUnique({
    where: { id: params.challengeId },
  });

  if (!challenge || challenge.purpose !== params.purpose) {
    return { ok: false as const, error: "Invalid verification challenge." };
  }
  if (challenge.consumedAt) {
    return { ok: false as const, error: "This code has already been used." };
  }
  if (challenge.expiresAt < new Date()) {
    return { ok: false as const, error: "This code has expired. Please request a new one." };
  }
  if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
    return { ok: false as const, error: "Too many incorrect attempts. Request a new code." };
  }

  const submittedHash = hashOtpCode(params.code.trim());
  const match =
    submittedHash.length === challenge.codeHash.length &&
    crypto.timingSafeEqual(Buffer.from(submittedHash), Buffer.from(challenge.codeHash));

  if (!match) {
    await prisma.otpChallenge.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    });
    return { ok: false as const, error: "Incorrect verification code." };
  }

  await prisma.otpChallenge.update({
    where: { id: challenge.id },
    data: { consumedAt: new Date() },
  });

  return { ok: true as const, challenge };
}

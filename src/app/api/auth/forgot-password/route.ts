import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { siteConfig } from "@/lib/site-config";

const forgotSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
});

export async function POST(req: NextRequest) {
  const limited = checkRateLimit(req, "auth-forgot-password", 6, 60_000);
  if (limited) return limited;

  try {
    const body = await req.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, email: true, isActive: true },
    });

    let devResetUrl: string | undefined;

    if (user && user.isActive) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      const resetUrl = `${siteConfig.siteUrl.replace(/\/$/, "")}/reset-password?token=${rawToken}`;
      const emailWebhook = process.env.EMAIL_WEBHOOK_URL?.trim();
      if (emailWebhook) {
        fetch(emailWebhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: user.email,
            subject: `${siteConfig.companyName} Password Reset`,
            resetUrl,
          }),
        }).catch((err) => console.error("Email reset webhook failed:", err));
      } else if (process.env.NODE_ENV !== "production") {
        devResetUrl = `/reset-password?token=${rawToken}`;
      }
    }

    return NextResponse.json({
      ok: true,
      message: "If an account exists for that email, a password reset link has been sent.",
      devResetUrl,
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Request failed." }, { status: 500 });
  }
}

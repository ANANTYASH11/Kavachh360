import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email().trim().toLowerCase(),
  phone: z.string().trim().min(8).max(20),
  password: z.string().min(8).max(100),
  companyName: z.string().trim().min(2).max(150),
  gstin: z.string().trim().max(20).optional().or(z.literal("")),
  billingAddress: z.string().trim().min(5).max(300),
  city: z.string().trim().min(2).max(80),
  dpdpConsent: z.literal(true, {
    error: "You must consent to personal data processing under the DPDP Act.",
  }),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: parsed.data.email,
          phone: parsed.data.phone,
          passwordHash,
          name: parsed.data.name,
          role: Role.CUSTOMER,
          dpdpConsentAt: new Date(),
        },
      });

      await tx.customerProfile.create({
        data: {
          userId: created.id,
          companyName: parsed.data.companyName,
          gstin: parsed.data.gstin || null,
          billingAddress: parsed.data.billingAddress,
          city: parsed.data.city,
        },
      });

      return created;
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    await recordAuditLog({
      actorId: user.id,
      action: "CUSTOMER_REGISTERED",
      entityType: "User",
      entityId: user.id,
      ipAddress: req.headers.get("x-forwarded-for") ?? null,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
        redirectTo: "/portal",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}

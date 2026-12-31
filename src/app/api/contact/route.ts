import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { LeadPriority } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(20),
  email: z.string().email().trim().toLowerCase().optional().or(z.literal("")),
  companyName: z.string().trim().max(150).optional().or(z.literal("")),
  city: z.string().trim().min(2).max(80),
  message: z.string().trim().min(5).max(1000),
  dpdpConsent: z.literal(true, {
    error: "Consent is required under the DPDP Act, 2023.",
  }),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid contact details." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const lead = await prisma.lead.create({
      data: {
        name: d.name,
        phone: d.phone,
        email: d.email || null,
        companyName: d.companyName || null,
        siteType: "General Inquiry",
        city: d.city,
        areaSqFt: 5000,
        durationMonths: 3,
        entryPoints: 1,
        hasPower: true,
        hasInternet: false,
        selectedSetupJson: { message: d.message },
        estimatedMonthly: 0,
        estimatedGst: 0,
        priority: LeadPriority.MEDIUM,
        source: "CONTACT",
        dpdpConsent: true,
      },
    });

    await recordAuditLog({
      action: "CONTACT_SUBMITTED",
      entityType: "Lead",
      entityId: lead.id,
      metadata: { city: d.city },
      ipAddress: req.headers.get("x-forwarded-for") ?? null,
    });

    return NextResponse.json({ leadId: lead.id }, { status: 201 });
  } catch (err) {
    console.error("Contact error:", err);
    return NextResponse.json({ error: "Failed to submit inquiry." }, { status: 500 });
  }
}

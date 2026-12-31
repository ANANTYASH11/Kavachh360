import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { LeadPriority } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { calculateQuoteEstimate, SiteType } from "@/lib/pricing";
import { recordAuditLog } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";

const leadSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(20),
  email: z.string().email().trim().toLowerCase().optional().or(z.literal("")),
  companyName: z.string().trim().max(150).optional().or(z.literal("")),
  siteType: z.enum([
    "Construction Site",
    "Material Yard",
    "Warehouse / Godown",
    "Event Venue",
    "Infrastructure / Roadwork",
  ]),
  city: z.string().trim().min(2).max(80),
  areaSqFt: z.coerce.number().int().min(500).max(500000),
  durationMonths: z.coerce.number().int().min(1).max(60),
  entryPoints: z.coerce.number().int().min(1).max(20),
  hasPower: z.boolean(),
  hasInternet: z.boolean(),
  includeMonitoring: z.boolean().optional(),
  includeAccessControl: z.boolean().optional(),
  selectedSetupJson: z.unknown().optional(),
  source: z.enum(["QUOTE_BUILDER", "3D_PLANNER", "SITE_ASSISTANT"]).optional(),
  dpdpConsent: z.literal(true, {
    error: "Consent is required under the DPDP Act, 2023.",
  }),
});

export async function POST(req: NextRequest) {
  const limited = checkRateLimit(req, "leads-create", 15, 60_000);
  if (limited) return limited;

  try {
    const body = await req.json();
    const parsed = leadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid quote request." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const estimate = calculateQuoteEstimate({
      siteType: d.siteType as SiteType,
      areaSqFt: d.areaSqFt,
      durationMonths: d.durationMonths,
      entryPoints: d.entryPoints,
      hasPower: d.hasPower,
      hasInternet: d.hasInternet,
      includeMonitoring: d.includeMonitoring,
      includeAccessControl: d.includeAccessControl,
    });

    const priority =
      estimate.discountedMonthly >= 15000
        ? LeadPriority.HIGH
        : estimate.discountedMonthly >= 7000
          ? LeadPriority.MEDIUM
          : LeadPriority.LOW;

    const lead = await prisma.lead.create({
      data: {
        name: d.name,
        phone: d.phone,
        email: d.email || null,
        companyName: d.companyName || null,
        siteType: d.siteType,
        city: d.city,
        areaSqFt: d.areaSqFt,
        durationMonths: d.durationMonths,
        entryPoints: d.entryPoints,
        hasPower: d.hasPower,
        hasInternet: d.hasInternet,
        selectedSetupJson: (d.selectedSetupJson ?? estimate.lines) as object,
        estimatedMonthly: estimate.discountedMonthly,
        estimatedGst: estimate.gstAmount,
        priority,
        source: d.source ?? "QUOTE_BUILDER",
        dpdpConsent: true,
      },
    });

    await recordAuditLog({
      action: "LEAD_CREATED",
      entityType: "Lead",
      entityId: lead.id,
      metadata: {
        source: lead.source,
        estimatedMonthly: lead.estimatedMonthly,
        city: lead.city,
      },
      ipAddress: req.headers.get("x-forwarded-for") ?? null,
    });

    return NextResponse.json({ leadId: lead.id, estimate }, { status: 201 });
  } catch (err) {
    console.error("Create lead error:", err);
    return NextResponse.json({ error: "Failed to save quote request." }, { status: 500 });
  }
}

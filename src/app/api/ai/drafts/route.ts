import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AIDraftStatus, AIDraftType, Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { formatInr } from "@/lib/pricing";
import { recordAuditLog } from "@/lib/audit";

const createDraftSchema = z.object({
  type: z.nativeEnum(AIDraftType),
});

const reviewDraftSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["APPROVED", "DISCARDED"]),
});

export async function GET() {
  const { errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse) return errorResponse;

  const drafts = await prisma.aIDraft.findMany({
    orderBy: { createdAt: "desc" },
    take: 25,
    include: { reviewedBy: { select: { name: true } } },
  });
  return NextResponse.json({ drafts });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = createDraftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid draft type." }, { status: 400 });
  }

  let targetEntityType = "System";
  let targetEntityId = "general";
  let contentJson: Record<string, string> = {};

  if (parsed.data.type === AIDraftType.LEAD_SUMMARY) {
    const lead = await prisma.lead.findFirst({ orderBy: { createdAt: "desc" } });
    targetEntityType = "Lead";
    targetEntityId = lead?.id ?? "none";
    contentJson = {
      title: `Lead Summary: ${lead?.name ?? "No leads"} (${lead?.priority ?? "MEDIUM"})`,
      body: lead
        ? `${lead.name} (${lead.companyName ?? "Individual"}) requested ${lead.siteType} coverage in ${lead.city} (${lead.areaSqFt} sq ft, ${lead.durationMonths} months). Est. ${formatInr(lead.estimatedMonthly)}/mo + GST. Power: ${lead.hasPower ? "Yes" : "No"}, Internet: ${lead.hasInternet ? "Yes" : "No"}.`
        : "No leads found.",
    };
  } else if (parsed.data.type === AIDraftType.QUOTE_DRAFT) {
    const lead = await prisma.lead.findFirst({ orderBy: { createdAt: "desc" } });
    targetEntityType = "Lead";
    targetEntityId = lead?.id ?? "none";
    contentJson = {
      title: `Draft Quote Proposal for ${lead?.name ?? "Customer"}`,
      body: lead
        ? `Recommended monthly rental: ${formatInr(lead.estimatedMonthly)} + ${formatInr(
            lead.estimatedGst
          )} GST = ${formatInr(lead.estimatedMonthly + lead.estimatedGst)}/mo. Subject to site survey.`
        : "No lead available for quote draft.",
    };
  } else if (parsed.data.type === AIDraftType.OVERDUE_REMINDER) {
    const inv = await prisma.invoice.findFirst({
      where: { status: { in: ["OVERDUE", "ISSUED"] } },
      include: { customer: true },
    });
    targetEntityType = "Invoice";
    targetEntityId = inv?.id ?? "none";
    contentJson = {
      title: `Payment Reminder Draft: ${inv?.invoiceNumber ?? "No open invoice"}`,
      body: inv
        ? `Dear ${inv.customer.companyName}, gentle reminder that invoice ${inv.invoiceNumber} for ${formatInr(
            inv.totalAmount - inv.paidAmount
          )} is due on ${inv.dueDate.toISOString().slice(0, 10)}. Please pay via your Customer Portal.`
        : "No unpaid invoices found.",
    };
  } else {
    const item = await prisma.equipmentItem.findFirst({
      where: { status: { in: ["MAINTENANCE", "DEPLOYED"] } },
      include: { model: true },
    });
    targetEntityType = "EquipmentItem";
    targetEntityId = item?.id ?? "none";
    contentJson = {
      title: `Maintenance Suggestion: ${item?.assetTag ?? "Fleet"}`,
      body: item
        ? `Schedule preventive solar/lens inspection for ${item.assetTag} (${item.serialNumber}, ${item.model.name}) currently ${item.status}.`
        : "All units recently inspected.",
    };
  }

  const draft = await prisma.aIDraft.create({
    data: {
      type: parsed.data.type,
      targetEntityType,
      targetEntityId,
      contentJson,
      createdByModel: process.env.AI_PROVIDER || "mock",
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "AI_DRAFT_GENERATED",
    entityType: "AIDraft",
    entityId: draft.id,
    metadata: { type: draft.type },
  });

  return NextResponse.json({ draft }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = reviewDraftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review payload." }, { status: 400 });
  }

  const draft = await prisma.aIDraft.update({
    where: { id: parsed.data.id },
    data: {
      status:
        parsed.data.status === "APPROVED"
          ? AIDraftStatus.APPROVED
          : AIDraftStatus.DISCARDED,
      reviewedById: user.id,
      reviewedAt: new Date(),
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: `AI_DRAFT_${parsed.data.status}`,
    entityType: "AIDraft",
    entityId: draft.id,
  });

  return NextResponse.json({ draft });
}

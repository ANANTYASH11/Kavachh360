import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { QuoteStatus, Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const createQuoteSchema = z.object({
  leadId: z.string().optional().nullable(),
  customerId: z.string().optional().nullable(),
  subtotalMonthly: z.coerce.number().int().min(0),
  setupFee: z.coerce.number().int().min(0).default(0),
  depositAmount: z.coerce.number().int().min(0).default(0),
  notes: z.string().max(1000).optional(),
});

const patchQuoteSchema = z.object({
  id: z.string().min(1),
  status: z.nativeEnum(QuoteStatus),
});

export async function GET() {
  const { errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse) return errorResponse;

  const quotes = await prisma.quote.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      lead: { select: { name: true, companyName: true, phone: true } },
      customer: { select: { companyName: true } },
    },
  });
  return NextResponse.json({ quotes });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = createQuoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid quote input." }, { status: 400 });
  }

  const d = parsed.data;
  const gstAmount = Math.round(d.subtotalMonthly * 0.18);
  const totalFirstMonth = d.subtotalMonthly + gstAmount + d.setupFee;
  const count = await prisma.quote.count();
  const quoteNumber = `QT-2026-${String(count + 1).padStart(4, "0")}`;

  const quote = await prisma.quote.create({
    data: {
      quoteNumber,
      leadId: d.leadId || null,
      customerId: d.customerId || null,
      subtotalMonthly: d.subtotalMonthly,
      setupFee: d.setupFee,
      gstAmount,
      totalFirstMonth,
      depositAmount: d.depositAmount,
      notes: d.notes ?? null,
      validUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      createdById: user.id,
      status: QuoteStatus.DRAFT,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "QUOTE_CREATED",
    entityType: "Quote",
    entityId: quote.id,
    metadata: { quoteNumber: quote.quoteNumber, totalFirstMonth },
  });

  return NextResponse.json({ quote }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = patchQuoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid quote update." }, { status: 400 });
  }

  const quote = await prisma.quote.update({
    where: { id: parsed.data.id },
    data: {
      status: parsed.data.status,
      approvedById:
        parsed.data.status === QuoteStatus.SENT ||
        parsed.data.status === QuoteStatus.ACCEPTED
          ? user.id
          : undefined,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "QUOTE_STATUS_UPDATED",
    entityType: "Quote",
    entityId: quote.id,
    metadata: { status: quote.status },
  });

  return NextResponse.json({ quote });
}

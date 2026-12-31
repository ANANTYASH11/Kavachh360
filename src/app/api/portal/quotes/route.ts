import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { QuoteStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const quoteActionSchema = z.object({
  quoteId: z.string().min(1),
  action: z.enum(["ACCEPT", "REJECT"]),
});

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse!;
  if (!user.customerProfile) {
    return NextResponse.json({ error: "Customer profile not found." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = quoteActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid quote action." }, { status: 400 });
  }

  const quote = await prisma.quote.findFirst({
    where: {
      id: parsed.data.quoteId,
      customerId: user.customerProfile.id,
    },
  });
  if (!quote) {
    return NextResponse.json({ error: "Quote not found." }, { status: 404 });
  }

  const nextStatus =
    parsed.data.action === "ACCEPT" ? QuoteStatus.ACCEPTED : QuoteStatus.REJECTED;

  const updated = await prisma.quote.update({
    where: { id: quote.id },
    data: { status: nextStatus },
  });

  await recordAuditLog({
    actorId: user.id,
    action: `QUOTE_${nextStatus}`,
    entityType: "Quote",
    entityId: updated.id,
  });

  return NextResponse.json({ quote: updated });
}

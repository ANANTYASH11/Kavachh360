import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { LeadPriority, LeadStatus, Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const patchLeadSchema = z.object({
  id: z.string().min(1),
  status: z.nativeEnum(LeadStatus).optional(),
  priority: z.nativeEnum(LeadPriority).optional(),
});

export async function GET() {
  const { errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse) return errorResponse;

  const leads = await prisma.lead.findMany({
    orderBy: { createdAt: "desc" },
    include: { assignedTo: { select: { name: true } } },
  });
  return NextResponse.json({ leads });
}

export async function PATCH(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = patchLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid lead update." }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;
  const lead = await prisma.lead.update({ where: { id }, data: updates });

  await recordAuditLog({
    actorId: user.id,
    action: "LEAD_UPDATED",
    entityType: "Lead",
    entityId: lead.id,
    metadata: updates,
  });

  return NextResponse.json({ lead });
}

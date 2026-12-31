import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { TicketPriority } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const ticketCreateSchema = z.object({
  siteId: z.string().optional().nullable(),
  subject: z.string().trim().min(4).max(150),
  description: z.string().trim().min(10).max(1000),
  priority: z.nativeEnum(TicketPriority).default(TicketPriority.MEDIUM),
});

export async function GET() {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse!;
  if (!user.customerProfile) {
    return NextResponse.json({ error: "Customer profile not found." }, { status: 403 });
  }

  const [tickets, sites] = await Promise.all([
    prisma.supportTicket.findMany({
      where: { customerId: user.customerProfile.id },
      orderBy: { createdAt: "desc" },
      include: { site: { select: { name: true } } },
    }),
    prisma.site.findMany({
      where: { customerId: user.customerProfile.id },
      select: { id: true, name: true },
    }),
  ]);

  return NextResponse.json({ tickets, sites });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse!;
  if (!user.customerProfile) {
    return NextResponse.json({ error: "Customer profile not found." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = ticketCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid ticket details." },
      { status: 400 }
    );
  }

  const count = await prisma.supportTicket.count();
  const ticketNumber = `TK-2026-${String(count + 1).padStart(4, "0")}`;

  const ticket = await prisma.supportTicket.create({
    data: {
      ticketNumber,
      customerId: user.customerProfile.id,
      siteId: parsed.data.siteId || null,
      subject: parsed.data.subject,
      description: parsed.data.description,
      priority: parsed.data.priority,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "TICKET_CREATED",
    entityType: "SupportTicket",
    entityId: ticket.id,
    metadata: { ticketNumber },
  });

  return NextResponse.json({ ticket }, { status: 201 });
}

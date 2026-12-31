import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { EquipmentStatus, InvoiceStatus, Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { formatInr } from "@/lib/pricing";

const querySchema = z.object({
  question: z.string().trim().min(2).max(300),
});

// Predefined, permission-checked, read-only queries (NO free-form SQL)
export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth([Role.OWNER, Role.STAFF, Role.TECHNICIAN]);
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = querySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid question." }, { status: 400 });
  }

  const q = parsed.data.question.toLowerCase();

  // 1. Due back this week / upcoming returns
  if (q.includes("due back") || q.includes("return") || q.includes("ending")) {
    const now = new Date();
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const due = await prisma.bookingEquipment.findMany({
      where: {
        returnedAt: null,
        endDate: { gte: now, lte: nextWeek },
      },
      include: {
        equipmentItem: { include: { model: true } },
        booking: { include: { site: true, customer: true } },
      },
    });
    if (due.length === 0) {
      return NextResponse.json({
        queryUsed: "READ_ONLY_DUE_BACK_THIS_WEEK",
        answer: "No rented equipment is scheduled for return in the next 7 days.",
      });
    }
    const lines = due.map(
      (d) =>
        `• ${d.equipmentItem.assetTag} (${d.equipmentItem.serialNumber}) at ${d.booking.site.name} — due ${d.endDate.toISOString().slice(0, 10)}`
    );
    return NextResponse.json({
      queryUsed: "READ_ONLY_DUE_BACK_THIS_WEEK",
      answer: `Equipment due back in the next 7 days (${due.length}):\n${lines.join("\n")}`,
    });
  }

  // 2. Overdue / unpaid invoices (OWNER & STAFF only)
  if (q.includes("overdue") || q.includes("unpaid") || q.includes("invoice")) {
    if (user.role === Role.TECHNICIAN) {
      return NextResponse.json({
        queryUsed: "PERMISSION_DENIED",
        answer: "Billing and invoice queries are restricted to Owner and Staff roles.",
      });
    }
    const invoices = await prisma.invoice.findMany({
      where: { status: { in: [InvoiceStatus.OVERDUE, InvoiceStatus.ISSUED, InvoiceStatus.PARTIAL] } },
      include: { customer: true },
    });
    const lines = invoices.map(
      (i) =>
        `• ${i.invoiceNumber} (${i.customer.companyName}): ${formatInr(
          i.totalAmount - i.paidAmount
        )} due ${i.dueDate.toISOString().slice(0, 10)} [${i.status}]`
    );
    return NextResponse.json({
      queryUsed: "READ_ONLY_UNPAID_INVOICES",
      answer:
        invoices.length > 0
          ? `Open/overdue invoices (${invoices.length}):\n${lines.join("\n")}`
          : "All issued invoices are currently paid.",
    });
  }

  // 3. Maintenance / damaged units
  if (q.includes("maintenance") || q.includes("repair") || q.includes("damaged")) {
    const items = await prisma.equipmentItem.findMany({
      where: { status: { in: [EquipmentStatus.MAINTENANCE, EquipmentStatus.DAMAGED] } },
      include: { model: true },
    });
    const lines = items.map(
      (i) => `• ${i.assetTag} (${i.serialNumber}) — ${i.model.name} [${i.status}] (${i.notes ?? i.warehouseLocation})`
    );
    return NextResponse.json({
      queryUsed: "READ_ONLY_MAINTENANCE_QUEUE",
      answer:
        items.length > 0
          ? `Units in maintenance/damaged (${items.length}):\n${lines.join("\n")}`
          : "No units are currently flagged for maintenance or damage.",
    });
  }

  // 4. Default: Fleet utilisation & open tickets summary
  const [total, deployed, available, openTickets] = await Promise.all([
    prisma.equipmentItem.count(),
    prisma.equipmentItem.count({ where: { status: EquipmentStatus.DEPLOYED } }),
    prisma.equipmentItem.count({ where: { status: EquipmentStatus.AVAILABLE } }),
    prisma.supportTicket.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
  ]);

  return NextResponse.json({
    queryUsed: "READ_ONLY_FLEET_SUMMARY",
    answer: `Fleet Summary:\n• Deployed: ${deployed} / ${total} units\n• Available in yard: ${available}\n• Open support tickets: ${openTickets}\n\nTry asking: "Which cameras are due back this week?", "Show unpaid invoices", or "Which units need maintenance?"`,
  });
}

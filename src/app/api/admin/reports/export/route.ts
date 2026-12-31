import { NextRequest, NextResponse } from "next/server";
import { Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

function escapeCsv(val: unknown): string {
  const str = String(val ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireAuth([Role.OWNER, Role.STAFF]);
  if (errorResponse) return errorResponse;

  const type = req.nextUrl.searchParams.get("type") || "invoices";

  if (type === "inventory") {
    const items = await prisma.equipmentItem.findMany({
      include: {
        model: { select: { name: true, sku: true } },
        currentSite: { select: { name: true, city: true } },
      },
      orderBy: { serialNumber: "asc" },
    });
    const rows = [
      ["Serial Number", "Asset Tag", "Model", "SKU", "Status", "Condition", "Location", "Current Site"],
      ...items.map((i) => [
        i.serialNumber,
        i.assetTag,
        i.model.name,
        i.model.sku,
        i.status,
        i.condition,
        i.warehouseLocation,
        i.currentSite ? `${i.currentSite.name} (${i.currentSite.city})` : "Yard",
      ]),
    ];
    const csv = rows.map((r) => r.map(escapeCsv).join(",")).join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="kavachh360-inventory.csv"',
      },
    });
  }

  const invoices = await prisma.invoice.findMany({
    include: {
      customer: { select: { companyName: true } },
      booking: { select: { bookingNumber: true } },
    },
    orderBy: { issueDate: "desc" },
  });
  const rows = [
    ["Invoice #", "Booking #", "Customer", "Issue Date", "Due Date", "Subtotal", "GST", "Total", "Paid", "Status"],
    ...invoices.map((inv) => [
      inv.invoiceNumber,
      inv.booking.bookingNumber,
      inv.customer.companyName,
      inv.issueDate.toISOString().slice(0, 10),
      inv.dueDate.toISOString().slice(0, 10),
      inv.subtotal,
      inv.gstAmount,
      inv.totalAmount,
      inv.paidAmount,
      inv.status,
    ]),
  ];
  const csv = rows.map((r) => r.map(escapeCsv).join(",")).join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="kavachh360-invoices.csv"',
    },
  });
}

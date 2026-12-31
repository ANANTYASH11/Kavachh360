import { redirect } from "next/navigation";
import { BookingStatus, EquipmentStatus, InvoiceStatus, Role } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatInr } from "@/lib/pricing";
import { AdminShell } from "@/components/AdminShell";
import { AdminAIConsole } from "@/components/AdminAIConsole";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (user.role === Role.CUSTOMER) redirect("/portal");

  const [
    activeBookings,
    totalItems,
    deployedItems,
    openLeads,
    invoices,
    depositsHeld,
    recentLogs,
  ] = await Promise.all([
    prisma.booking.findMany({
      where: { status: { in: [BookingStatus.ACTIVE, BookingStatus.CONFIRMED] } },
      select: { monthlyRate: true },
    }),
    prisma.equipmentItem.count(),
    prisma.equipmentItem.count({ where: { status: EquipmentStatus.DEPLOYED } }),
    prisma.lead.count({ where: { status: { in: ["NEW", "CONTACTED"] } } }),
    prisma.invoice.findMany({
      select: { totalAmount: true, paidAmount: true, status: true },
    }),
    prisma.securityDeposit.aggregate({
      where: { status: "HELD" },
      _sum: { amountHeld: true },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { actor: { select: { name: true, role: true } } },
    }),
  ]);

  const activeMrr = activeBookings.reduce((s, b) => s + b.monthlyRate, 0);
  const totalCollected = invoices.reduce((s, i) => s + i.paidAmount, 0);
  const overdueCount = invoices.filter((i) => i.status === InvoiceStatus.OVERDUE).length;
  const utilisationPct = totalItems > 0 ? Math.round((deployedItems / totalItems) * 100) : 0;

  return (
    <AdminShell user={user} activePath="/admin">
      <div className="border-b border-[#CBD5E1] pb-5">
        <p className="font-mono text-xs uppercase tracking-wider text-[#0F2A47]">
          Revenue &amp; Fleet Overview
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#050A12]">Operations Dashboard</h1>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-[#CBD5E1] bg-white p-5">
          <p className="font-mono text-xs uppercase text-[#475569]">Active Monthly Revenue</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#050A12]">
            {formatInr(activeMrr)}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            {activeBookings.length} active/confirmed bookings
          </p>
        </div>

        <div className="border border-[#CBD5E1] bg-white p-5">
          <p className="font-mono text-xs uppercase text-[#475569]">Equipment Utilisation</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0F2A47]">
            {utilisationPct}%
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            {deployedItems} of {totalItems} serialized units deployed
          </p>
        </div>

        <div className="border border-[#CBD5E1] bg-white p-5">
          <p className="font-mono text-xs uppercase text-[#475569]">Deposits Held</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#050A12]">
            {formatInr(depositsHeld._sum.amountHeld ?? 0)}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            Collected: {formatInr(totalCollected)} · Overdue: {overdueCount}
          </p>
        </div>

        <div className="border border-[#CBD5E1] bg-white p-5">
          <p className="font-mono text-xs uppercase text-[#475569]">Open Leads</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#050A12]">{openLeads}</p>
          <p className="mt-1 text-xs text-[#475569]">New &amp; contacted inquiries</p>
        </div>
      </div>

      {/* Admin AI Assistant & Staff-Reviewed Drafts */}
      <AdminAIConsole />

      {/* Recent Audit Log */}
      <div className="mt-8 border border-[#CBD5E1] bg-white p-6">
        <h2 className="text-base font-bold text-[#050A12]">Recent Audit Activity</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#CBD5E1] font-mono uppercase text-[#475569]">
                <th className="py-2 pr-4">Time</th>
                <th className="py-2 pr-4">Actor</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {recentLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2 pr-4 font-mono text-[#475569]">
                    {new Date(log.createdAt).toLocaleString("en-IN")}
                  </td>
                  <td className="py-2 pr-4 font-medium text-[#050A12]">
                    {log.actor?.name ?? "Public / System"}
                  </td>
                  <td className="py-2 pr-4 font-mono text-[#0F2A47]">{log.action}</td>
                  <td className="py-2 font-mono text-[#475569]">
                    {log.entityType} ({log.entityId.slice(0, 10)})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}

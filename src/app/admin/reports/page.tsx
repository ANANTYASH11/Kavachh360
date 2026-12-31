import { redirect } from "next/navigation";
import { Role } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatInr } from "@/lib/pricing";
import { AdminShell } from "@/components/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (!([Role.OWNER, Role.STAFF] as Role[]).includes(user.role)) redirect("/portal");

  const [invoices, deposits, equipment, incidents] = await Promise.all([
    prisma.invoice.findMany({
      select: { totalAmount: true, paidAmount: true, gstAmount: true, status: true },
    }),
    prisma.securityDeposit.findMany({
      select: { amountHeld: true, amountRefunded: true, status: true },
    }),
    prisma.equipmentItem.groupBy({
      by: ["status"],
      _count: { id: true },
    }),
    prisma.damageTheftReport.groupBy({
      by: ["type"],
      _count: { id: true },
      _sum: { estimatedCost: true },
    }),
  ]);

  const totalBilled = invoices.reduce((s, i) => s + i.totalAmount, 0);
  const totalCollected = invoices.reduce((s, i) => s + i.paidAmount, 0);
  const totalGst = invoices.reduce((s, i) => s + i.gstAmount, 0);
  const totalDepositsHeld = deposits.reduce(
    (s, d) => s + (d.amountHeld - d.amountRefunded),
    0
  );

  return (
    <AdminShell user={user} activePath="/admin/reports">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="font-mono text-xs uppercase text-slate-500">Analytics &amp; Exports</p>
          <h1 className="text-2xl font-bold text-[#050a12]">
            Revenue, Utilisation &amp; Compliance Reports
          </h1>
        </div>
        <div className="flex gap-2">
          <a
            href="/api/admin/reports/export?type=invoices"
            className="bg-[#050a12] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
          >
            Export Invoices CSV
          </a>
          <a
            href="/api/admin/reports/export?type=inventory"
            className="border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#050a12] hover:bg-slate-50"
          >
            Export Serial Stock CSV
          </a>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-slate-200 bg-white p-5">
          <p className="font-mono text-xs uppercase text-slate-500">Total Billed (incl. GST)</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#050a12]">
            {formatInr(totalBilled)}
          </p>
        </div>
        <div className="border border-slate-200 bg-white p-5">
          <p className="font-mono text-xs uppercase text-slate-500">Total Collected</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700">
            {formatInr(totalCollected)}
          </p>
        </div>
        <div className="border border-slate-200 bg-white p-5">
          <p className="font-mono text-xs uppercase text-slate-500">GST Billed (18%)</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#050a12]">
            {formatInr(totalGst)}
          </p>
        </div>
        <div className="border border-slate-200 bg-white p-5">
          <p className="font-mono text-xs uppercase text-slate-500">Net Deposits Held</p>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-700">
            {formatInr(totalDepositsHeld)}
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-[#050a12] mb-3">
            Equipment Fleet Utilisation (by Serial Status)
          </h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 font-mono uppercase text-slate-500">
                <th className="py-2">Status</th>
                <th className="py-2 text-right">Units</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {equipment.map((e) => (
                <tr key={e.status}>
                  <td className="py-2 font-mono">{e.status}</td>
                  <td className="py-2 text-right font-mono font-bold">{e._count.id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-[#050a12] mb-3">
            Damage &amp; Theft Claims Summary
          </h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 font-mono uppercase text-slate-500">
                <th className="py-2">Incident Type</th>
                <th className="py-2 text-right">Reports</th>
                <th className="py-2 text-right">Estimated Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {incidents.map((inc) => (
                <tr key={inc.type}>
                  <td className="py-2 font-mono">{inc.type}</td>
                  <td className="py-2 text-right font-mono">{inc._count.id}</td>
                  <td className="py-2 text-right font-mono font-bold">
                    {formatInr(inc._sum.estimatedCost ?? 0)}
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

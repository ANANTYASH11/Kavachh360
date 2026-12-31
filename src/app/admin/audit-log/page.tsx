import { redirect } from "next/navigation";
import { Role } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogPage() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (user.role === Role.CUSTOMER) redirect("/portal");

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { actor: { select: { name: true, email: true, role: true } } },
  });

  return (
    <AdminShell user={user} activePath="/admin/audit-log">
      <div className="border-b border-[#CBD5E1] pb-4">
        <p className="font-mono text-xs uppercase text-[#0F2A47]">Compliance &amp; Security</p>
        <h1 className="text-2xl font-bold text-[#050A12]">Audit Log</h1>
      </div>

      <div className="mt-6 overflow-x-auto border border-[#CBD5E1] bg-white">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#CBD5E1] bg-[#F8FAFC] font-mono uppercase text-[#475569]">
              <th className="p-3">Timestamp</th>
              <th className="p-3">Actor</th>
              <th className="p-3">Action</th>
              <th className="p-3">Entity</th>
              <th className="p-3">Metadata</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6]">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="p-3 font-mono text-[#475569]">
                  {new Date(log.createdAt).toLocaleString("en-IN")}
                </td>
                <td className="p-3">
                  {log.actor ? `${log.actor.name} (${log.actor.role})` : "Public / System"}
                </td>
                <td className="p-3 font-mono font-semibold text-[#0F2A47]">{log.action}</td>
                <td className="p-3 font-mono">
                  {log.entityType}:{log.entityId.slice(0, 10)}
                </td>
                <td className="p-3 font-mono text-[11px] text-[#475569]">
                  {JSON.stringify(log.metadata)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}

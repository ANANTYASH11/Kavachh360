import { redirect } from "next/navigation";
import { Role } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (user.role === Role.CUSTOMER) redirect("/portal");

  const customers = await prisma.customerProfile.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true, email: true, phone: true } },
      sites: true,
      _count: { select: { bookings: true } },
    },
  });

  return (
    <AdminShell user={user} activePath="/admin/customers">
      <div className="border-b border-[#CBD5E1] pb-4">
        <p className="font-mono text-xs uppercase text-[#0F2A47]">Accounts</p>
        <h1 className="text-2xl font-bold text-[#050A12]">Customers &amp; Sites</h1>
      </div>

      <div className="mt-6 space-y-4">
        {customers.map((c) => (
          <div key={c.id} className="border border-[#CBD5E1] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#050A12]">{c.companyName}</h2>
                <p className="text-xs text-[#475569]">
                  Contact: {c.user.name} · {c.user.email} · {c.user.phone}
                </p>
                <p className="mt-1 font-mono text-xs text-[#475569]">
                  GSTIN: {c.gstin ?? "Not provided"} · {c.billingAddress}, {c.city}
                </p>
              </div>
              <span className="border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1 font-mono text-xs">
                {c._count.bookings} booking(s)
              </span>
            </div>

            <div className="mt-4 border-t border-[#EFECE6] pt-3">
              <p className="font-mono text-[11px] uppercase text-[#475569]">
                Registered Sites ({c.sites.length})
              </p>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {c.sites.map((s) => (
                  <div key={s.id} className="border border-[#CBD5E1] bg-[#F8FAFC] p-3 text-xs">
                    <p className="font-bold text-[#050A12]">{s.name}</p>
                    <p className="text-[#475569]">
                      {s.siteType} · {s.address}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#475569]">
                      Power: {s.hasPower ? "Yes" : "No"} · Internet: {s.hasInternet ? "Yes" : "No"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}

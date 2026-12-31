import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatInr } from "@/lib/pricing";
import { PortalShell } from "@/components/PortalShell";

export const dynamic = "force-dynamic";

export default async function PortalQuotesPage() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (!user.customerProfile) redirect("/admin");

  const quotes = await prisma.quote.findMany({
    where: { customerId: user.customerProfile.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <PortalShell user={user} activePath="/portal/quotes">
      <div className="border-b border-[#CBD5E1] pb-4">
        <p className="font-mono text-xs uppercase text-[#0F2A47]">Proposals</p>
        <h1 className="text-2xl font-bold text-[#050A12]">Your Quotes</h1>
      </div>

      <div className="mt-6 space-y-4">
        {quotes.map((q) => (
          <div key={q.id} className="border border-[#CBD5E1] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold text-[#050A12]">
                {q.quoteNumber}
              </span>
              <span className="border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-xs">
                {q.status}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-4 font-mono text-xs">
              <div>
                <span className="text-[#475569]">Monthly + GST:</span>{" "}
                <strong>{formatInr(q.subtotalMonthly + q.gstAmount)}</strong>
              </div>
              <div>
                <span className="text-[#475569]">Setup:</span>{" "}
                <strong>{formatInr(q.setupFee)}</strong>
              </div>
              <div>
                <span className="text-[#475569]">Deposit:</span>{" "}
                <strong>{formatInr(q.depositAmount)}</strong>
              </div>
            </div>
          </div>
        ))}
      </div>
    </PortalShell>
  );
}

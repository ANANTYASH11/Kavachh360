import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatInr } from "@/lib/pricing";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { AddToCartButton } from "@/components/AddToCartButton";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Compare Equipment",
  description: "Side-by-side comparison of rental CCTV, solar poles, and site WiFi equipment with differences highlighted.",
};

function hasDiff(values: string[]): boolean {
  return new Set(values).size > 1;
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ slugs?: string }>;
}) {
  const { slugs } = await searchParams;
  const slugList = (slugs ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  const items = slugList.length
    ? await prisma.service.findMany({
        where: { slug: { in: slugList }, isActive: true },
      })
    : await prisma.service.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        take: 3,
      });

  const allSpecKeys = Array.from(
    new Set(
      items.flatMap((i) => Object.keys((i.specsJson ?? {}) as Record<string, string>))
    )
  );

  const rentDiff = hasDiff(items.map((i) => String(i.baseMonthlyRate)));
  const setupDiff = hasDiff(items.map((i) => String(i.setupFee)));
  const depositDiff = hasDiff(
    items.map((i) =>
      String(i.depositAmount > 0 ? i.depositAmount : Math.round(i.baseMonthlyRate * 1.5))
    )
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-[1240px] px-6">
          <Link
            href="/equipment"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-[#E0A526]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Equipment Catalogue
          </Link>

          <div className="mt-4 border-b border-white/15 pb-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Side-by-Side Specs · Differences Highlighted
            </p>
            <h1 className="mt-1 font-anton text-4xl text-white">
              Compare Equipment
            </h1>
          </div>

          <div className="mt-8 overflow-x-auto border border-white/15 bg-[#0b1626]">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/15">
                  <th className="p-4 font-mono text-xs uppercase text-white/60 w-52">
                    Feature / Spec
                  </th>
                  {items.map((item) => (
                    <th key={item.id} className="p-4 align-top">
                      <img
                        src={item.imageUrl || `/images/equipment/${item.slug}.svg`}
                        alt={item.name}
                        loading="lazy"
                        className="mb-3 h-28 w-full object-cover bg-[#050a12] border border-white/10"
                      />
                      <p className="font-mono text-[11px] uppercase text-[#E0A526]">
                        {item.category.replace("_", " ")}
                      </p>
                      <Link
                        href={`/equipment/${item.slug}`}
                        className="mt-1 block text-base font-bold text-white hover:text-[#E0A526]"
                      >
                        {item.name}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                <tr className={rentDiff ? "bg-[#E0A526]/10 border-l-2 border-[#E0A526]" : ""}>
                  <td className="p-4 font-mono text-xs uppercase text-white/70">
                    Monthly Rent {rentDiff && <span className="ml-1 text-[10px] text-[#E0A526]">DIFF</span>}
                  </td>
                  {items.map((item) => (
                    <td key={item.id} className="p-4 font-mono font-bold text-[#E0A526]">
                      {formatInr(item.baseMonthlyRate)}{" "}
                      <span className="text-xs font-normal text-white/60">/ {item.unitLabel}</span>
                    </td>
                  ))}
                </tr>
                <tr className={setupDiff ? "bg-[#E0A526]/10 border-l-2 border-[#E0A526]" : ""}>
                  <td className="p-4 font-mono text-xs uppercase text-white/70">
                    Installation / Setup {setupDiff && <span className="ml-1 text-[10px] text-[#E0A526]">DIFF</span>}
                  </td>
                  {items.map((item) => (
                    <td key={item.id} className="p-4 font-mono text-white">
                      {item.setupFee > 0 ? formatInr(item.setupFee) : "Included"}
                    </td>
                  ))}
                </tr>
                <tr className={depositDiff ? "bg-[#E0A526]/10 border-l-2 border-[#E0A526]" : ""}>
                  <td className="p-4 font-mono text-xs uppercase text-white/70">
                    Refundable Deposit {depositDiff && <span className="ml-1 text-[10px] text-[#E0A526]">DIFF</span>}
                  </td>
                  {items.map((item) => {
                    const dep =
                      item.depositAmount > 0
                        ? item.depositAmount
                        : Math.round(item.baseMonthlyRate * 1.5);
                    return (
                      <td key={item.id} className="p-4 font-mono text-white">
                        {dep > 0 ? formatInr(dep) : "₹0"}
                      </td>
                    );
                  })}
                </tr>
                {allSpecKeys.map((key) => {
                  const vals = items.map((i) => {
                    const specs = (i.specsJson ?? {}) as Record<string, string>;
                    return String(specs[key] ?? "—");
                  });
                  const diff = hasDiff(vals);
                  return (
                    <tr
                      key={key}
                      className={diff ? "bg-[#E0A526]/10 border-l-2 border-[#E0A526]" : ""}
                    >
                      <td className="p-4 font-mono text-xs uppercase text-white/70">
                        {key} {diff && <span className="ml-1 text-[10px] text-[#E0A526]">DIFF</span>}
                      </td>
                      {vals.map((val, idx) => (
                        <td key={items[idx].id} className="p-4 text-white/90">
                          {val}
                        </td>
                      ))}
                    </tr>
                  );
                })}
                <tr>
                  <td className="p-4 font-mono text-xs uppercase text-white/60">Action</td>
                  {items.map((item) => (
                    <td key={item.id} className="p-4">
                      <AddToCartButton
                        item={{
                          serviceId: item.id,
                          slug: item.slug,
                          name: item.name,
                          category: item.category,
                          baseMonthlyRate: item.baseMonthlyRate,
                          setupFee: item.setupFee,
                          depositAmount:
                            item.depositAmount > 0
                              ? item.depositAmount
                              : Math.round(item.baseMonthlyRate * 1.5),
                          unitLabel: item.unitLabel,
                        }}
                      />
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </main>
      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

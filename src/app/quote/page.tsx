import { prisma } from "@/lib/prisma";
import type { ServiceRateMap } from "@/lib/pricing";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { QuoteBuilderClient } from "@/components/QuoteBuilderClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Instant Quote Builder",
  description:
    "Calculate an instant monthly rental estimate with 18% GST for construction site CCTV, solar camera poles, and 4G/5G WiFi.",
};

export default async function QuotePage({
  searchParams,
}: {
  searchParams: Promise<{ setup?: string }>;
}) {
  const params = await searchParams;
  const services = await prisma.service.findMany({
    where: { isActive: true },
    select: { slug: true, name: true, baseMonthlyRate: true, setupFee: true },
  });

  const serviceRates: ServiceRateMap = {};
  for (const s of services) {
    serviceRates[s.slug] = {
      name: s.name,
      baseMonthlyRate: s.baseMonthlyRate,
      setupFee: s.setupFee,
    };
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-[1240px] px-6">
          <div className="mb-8 border-b border-white/15 pb-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Transparent Pricing
            </p>
            <h1 className="mt-2 font-anton text-4xl sm:text-5xl tracking-tight text-white">
              Site Security Quote Builder
            </h1>
            <p className="mt-2 max-w-2xl text-base text-white/75">
              Configure your site size, entry points, and utility availability to get a
              realistic monthly rental estimate with GST.
            </p>
          </div>

          <QuoteBuilderClient
            initialSetupParam={params.setup}
            serviceRates={serviceRates}
          />
        </div>
      </main>
      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { ServicesCatalogClient } from "@/components/ServicesCatalogClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Security & Connectivity Rental Services",
  description:
    "Browse CCTV cameras, solar camera poles, temporary 4G/5G WiFi, intrusion alarms, and gate access control available on monthly rent.",
};

export default async function ServicesPage() {
  const services = await prisma.service.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  const items = services.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    category: s.category,
    shortDesc: s.shortDesc,
    unitLabel: s.unitLabel,
    baseMonthlyRate: s.baseMonthlyRate,
    setupFee: s.setupFee,
    specsJson: (s.specsJson ?? {}) as Record<string, string>,
  }));

  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-[1240px] px-6">
          <div className="border-b border-white/15 pb-8">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Equipment &amp; Managed Services
            </p>
            <h1 className="mt-2 font-anton text-4xl sm:text-5xl tracking-tight text-white">
              Rental Catalog
            </h1>
            <p className="mt-3 max-w-2xl text-base text-white/75">
              Every unit is tested in our yard before dispatch and backed by on-site
              maintenance. Prices shown are monthly rental rates excluding 18% GST.
            </p>
          </div>

          <ServicesCatalogClient services={items} />
        </div>
      </main>
      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

import { Suspense } from "react";
import { BookingStatus, EquipmentStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import {
  EquipmentCatalogueClient,
  type EquipmentCatalogItem,
} from "@/components/EquipmentCatalogueClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Rental Equipment Catalogue",
  description:
    "Filter, compare, and rent CCTV cameras, solar camera poles, 4G/5G WiFi, intrusion alarms, and gate access control.",
};

function CatalogueSkeleton() {
  return (
    <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 animate-pulse">
      <div className="hidden lg:block lg:col-span-3 h-96 bg-[#0b1626] border border-white/10" />
      <div className="lg:col-span-9 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="h-96 bg-[#0b1626] border border-white/10" />
        ))}
      </div>
    </div>
  );
}

export default async function EquipmentCataloguePage() {
  const services = await prisma.service.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      _count: { select: { quoteLineItems: true } },
      equipmentModels: {
        include: {
          items: {
            where: {
              status: {
                in: [
                  EquipmentStatus.AVAILABLE,
                  EquipmentStatus.RESERVED,
                  EquipmentStatus.DEPLOYED,
                ],
              },
            },
            include: {
              bookingAllocations: {
                where: {
                  returnedAt: null,
                  booking: {
                    status: {
                      notIn: [BookingStatus.CANCELLED, BookingStatus.COMPLETED],
                    },
                  },
                },
                select: { id: true },
              },
              _count: { select: { bookingAllocations: true } },
            },
          },
        },
      },
    },
  });

  const items: EquipmentCatalogItem[] = services.map((s) => {
    const allUnits = s.equipmentModels.flatMap((m) => m.items);
    const totalStock = allUnits.length;
    const freeUnits = allUnits.filter((u) => u.bookingAllocations.length === 0).length;
    const availableCount =
      s.category === "SERVICE" ? 99 : totalStock === 0 ? 5 : freeUnits;
    const orderCount =
      allUnits.reduce((sum, u) => sum + u._count.bookingAllocations, 0) +
      s._count.quoteLineItems;

    return {
      id: s.id,
      slug: s.slug,
      name: s.name,
      category: s.category,
      shortDesc: s.shortDesc,
      unitLabel: s.unitLabel,
      baseMonthlyRate: s.baseMonthlyRate,
      setupFee: s.setupFee,
      depositAmount:
        s.depositAmount > 0 ? s.depositAmount : Math.round(s.baseMonthlyRate * 1.5),
      imageUrl: s.imageUrl || `/images/equipment/${s.slug}.svg`,
      specsJson: (s.specsJson ?? {}) as Record<string, string>,
      availableCount,
      inStock: availableCount > 0,
      orderCount,
    };
  });

  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-10">
        <div className="mx-auto max-w-[1240px] px-6">
          <div className="border-b border-white/15 pb-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Site Security &amp; Connectivity Rentals
            </p>
            <h1 className="mt-1 font-anton text-4xl sm:text-5xl tracking-tight text-white">
              Equipment Catalogue
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-white/75">
              Filter by specs, check live stock, compare up to 3 units, and add directly to
              your rental cart. Prices exclude 18% GST.
            </p>
          </div>

          <Suspense fallback={<CatalogueSkeleton />}>
            <EquipmentCatalogueClient items={items} />
          </Suspense>
        </div>
      </main>
      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

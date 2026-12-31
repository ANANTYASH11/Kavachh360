import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatInr } from "@/lib/pricing";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { EquipmentDetailClient } from "@/components/EquipmentDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const svc = await prisma.service.findUnique({ where: { slug } });
  return {
    title: svc ? `${svc.name} on Rent` : "Equipment Detail",
    description: svc?.shortDesc,
  };
}

export default async function EquipmentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = await prisma.service.findUnique({
    where: { slug, isActive: true },
  });

  if (!service) notFound();

  const related = await prisma.service.findMany({
    where: { isActive: true, id: { not: service.id } },
    orderBy: { sortOrder: "asc" },
    take: 3,
  });

  const galleryImages = Array.isArray(service.galleryImagesJson)
    ? (service.galleryImagesJson as string[])
    : [];
  const boxContents = Array.isArray(service.boxContentsJson)
    ? (service.boxContentsJson as string[])
    : [];
  const faqs = Array.isArray(service.faqsJson)
    ? (service.faqsJson as { q: string; a: string }[])
    : [];
  const durationDiscounts =
    (service.durationDiscountsJson as Record<string, number>) ?? {};

  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-10">
        <div className="mx-auto max-w-[1240px] px-6">
          <Link
            href="/equipment"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-[#E0A526]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Equipment Catalogue
          </Link>

          <EquipmentDetailClient
            product={{
              id: service.id,
              slug: service.slug,
              name: service.name,
              category: service.category,
              shortDesc: service.shortDesc,
              description: service.description,
              unitLabel: service.unitLabel,
              baseMonthlyRate: service.baseMonthlyRate,
              setupFee: service.setupFee,
              depositAmount:
                service.depositAmount > 0
                  ? service.depositAmount
                  : Math.round(service.baseMonthlyRate * 1.5),
              modelUrl: service.modelUrl,
              glbModelUrl: service.glbModelUrl,
              imageUrl: service.imageUrl || `/images/equipment/${service.slug}.svg`,
              galleryImages: galleryImages.length
                ? galleryImages
                : [service.imageUrl || `/images/equipment/${service.slug}.svg`],
              specs: (service.specsJson ?? {}) as Record<string, string>,
              boxContents,
              faqs,
              durationDiscounts,
              termsSummary:
                service.termsSummary ||
                "Minimum 1-month rental. Refundable security deposit returned within 5–7 working days after pickup.",
              cameraRangeMeters: service.cameraRangeMeters,
              cameraFovDeg: service.cameraFovDeg,
            }}
          />

          {/* Related Items */}
          {related.length > 0 && (
            <section className="mt-14 border-t border-white/15 pt-10">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-anton text-2xl text-white">Related Equipment</h2>
                <Link
                  href="/equipment"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#E0A526] hover:underline"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {related.map((rel) => (
                  <Link
                    key={rel.id}
                    href={`/equipment/${rel.slug}`}
                    className="border border-white/15 bg-[#0b1626] p-4 hover:border-[#E0A526] transition"
                  >
                    <img
                      src={rel.imageUrl || `/images/equipment/${rel.slug}.svg`}
                      alt={rel.name}
                      loading="lazy"
                      className="h-36 w-full object-cover bg-[#050a12]"
                    />
                    <p className="mt-3 font-bold text-white">{rel.name}</p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#E0A526]">
                      {formatInr(rel.baseMonthlyRate)} / mo
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

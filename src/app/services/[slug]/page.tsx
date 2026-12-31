import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatInr } from "@/lib/pricing";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { ProductViewer3D } from "@/components/three/ProductViewer3D";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { AddToCartButton } from "@/components/AddToCartButton";

export const dynamic = "force-dynamic";

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = await prisma.service.findUnique({
    where: { slug },
  });

  if (!service || !service.isActive) {
    notFound();
  }

  const specs = (service.specsJson ?? {}) as Record<string, string>;

  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-10">
        <div className="mx-auto max-w-[1240px] px-6">
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-[#E0A526]"
          >
            <ArrowLeft className="h-4 w-4" /> All Services
          </Link>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <ProductViewer3D
                name={service.name}
                category={service.category}
                slug={service.slug}
                modelUrl={service.modelUrl}
              />
            </div>

            <Card className="lg:col-span-7 p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
                {service.category.replace("_", " ")}
              </p>
              <h1 className="mt-2 font-anton text-3xl sm:text-4xl text-white">
                {service.name}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-white/80">
                {service.description}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4 border-y border-white/15 py-5">
                <div>
                  <p className="font-mono text-xs uppercase text-white/60">Monthly Rental</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#E0A526]">
                    {formatInr(service.baseMonthlyRate)}
                    <span className="ml-1 text-xs font-normal text-white/65">
                      / {service.unitLabel}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs uppercase text-white/60">
                    One-Time Setup Fee
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-white">
                    {service.setupFee > 0 ? formatInr(service.setupFee) : "Included"}
                  </p>
                </div>
              </div>

              <h2 className="mt-6 text-xs font-bold uppercase tracking-wider text-[#E0A526]">
                Technical Specifications
              </h2>
              <dl className="mt-3 divide-y divide-white/15 border border-white/15 bg-[#050a12]">
                {Object.entries(specs).map(([key, value]) => (
                  <div key={key} className="grid grid-cols-3 gap-4 px-4 py-2.5 text-sm">
                    <dt className="font-mono text-xs uppercase text-white/60">{key}</dt>
                    <dd className="col-span-2 font-medium text-white">{String(value)}</dd>
                  </div>
                ))}
                {service.cameraRangeMeters && (
                  <div className="grid grid-cols-3 gap-4 px-4 py-2.5 text-sm">
                    <dt className="font-mono text-xs uppercase text-white/60">
                      Approx. Coverage
                    </dt>
                    <dd className="col-span-2 font-medium text-white">
                      {service.cameraRangeMeters}m range · {service.cameraFovDeg ?? 85}° FOV
                      (subject to site survey)
                    </dd>
                  </div>
                )}
              </dl>

              <ul className="mt-6 space-y-2 text-sm text-white/80">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#E0A526]" />
                  Includes technician installation, health monitoring, and 24-hour hardware swap.
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#E0A526]" />
                  18% GST billed monthly; refundable security deposit applies per booking.
                </li>
              </ul>

              <div className="mt-8 flex flex-wrap gap-3">
                <AddToCartButton
                  item={{
                    serviceId: service.id,
                    slug: service.slug,
                    name: service.name,
                    category: service.category,
                    baseMonthlyRate: service.baseMonthlyRate,
                    setupFee: service.setupFee,
                    unitLabel: service.unitLabel,
                  }}
                  className="px-6 py-3 text-sm"
                />
                <LinkButton href="/quote" variant="outline" className="px-6 py-3">
                  Include in Quote Builder
                </LinkButton>
                <LinkButton href="/contact" variant="outline" className="px-6 py-3">
                  Ask an Engineer
                </LinkButton>
              </div>
            </Card>
          </div>
        </div>
      </main>
      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

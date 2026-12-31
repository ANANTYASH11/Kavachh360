import { Check } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatInr } from "@/lib/pricing";
import { siteConfig } from "@/lib/site-config";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Packages & Pricing",
  description:
    "Pre-configured CCTV, solar pole, and 4G/5G WiFi rental packages with transparent monthly pricing and GST.",
};

export default async function PackagesPage() {
  const packages = await prisma.package.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      items: {
        include: { service: true },
      },
    },
  });

  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-[1240px] px-6">
          <div className="border-b border-white/15 pb-8">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Ready-to-Deploy Kits
            </p>
            <h1 className="mt-2 font-anton text-4xl sm:text-5xl tracking-tight text-white">
              Packages &amp; Pricing
            </h1>
            <p className="mt-2 max-w-2xl text-base text-white/75">
              All packages include installation, health monitoring, and hardware swap SLA.
              18% GST applies on monthly rental and setup fees.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
            {packages.map((pkg) => {
              const gst = Math.round(pkg.monthlyRate * siteConfig.gstRate);
              return (
                <Card key={pkg.id} className="flex flex-col justify-between p-6 sm:p-8">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
                      {pkg.targetSiteType}
                    </span>
                    <h2 className="mt-2 text-2xl font-bold text-white">{pkg.name}</h2>
                    <p className="mt-2 text-sm text-white/75">{pkg.description}</p>

                    <div className="mt-6 grid grid-cols-3 gap-4 border-y border-white/15 py-4">
                      <div>
                        <span className="font-mono text-xs uppercase text-white/60">
                          Monthly (excl. GST)
                        </span>
                        <p className="mt-1 font-mono text-xl font-bold text-white">
                          {formatInr(pkg.monthlyRate)}
                        </p>
                      </div>
                      <div>
                        <span className="font-mono text-xs uppercase text-white/60">
                          Monthly (incl. GST)
                        </span>
                        <p className="mt-1 font-mono text-xl font-bold text-[#E0A526]">
                          {formatInr(pkg.monthlyRate + gst)}
                        </p>
                      </div>
                      <div>
                        <span className="font-mono text-xs uppercase text-white/60">
                          Setup / Deposit
                        </span>
                        <p className="mt-1 font-mono text-sm font-semibold text-white">
                          {formatInr(pkg.setupFee)} / {formatInr(pkg.depositAmount)}
                        </p>
                      </div>
                    </div>

                    <ul className="mt-5 space-y-2 text-sm text-white/90">
                      {pkg.items.map((item) => (
                        <li key={item.id} className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-[#E0A526]" />
                          <span>
                            <strong>{item.quantity}x</strong> {item.service.name}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 flex flex-wrap gap-3">
                    <LinkButton href="/quote" variant="primary">
                      Customize in Quote Builder
                    </LinkButton>
                    <LinkButton href="/contact" variant="outline">
                      Book Site Survey
                    </LinkButton>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </main>
      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

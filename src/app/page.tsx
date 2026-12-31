import { prisma } from "@/lib/prisma";
import { siteConfig } from "@/lib/site-config";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { NightHero } from "@/components/NightHero";
import { SitePlanEstimator } from "@/components/SitePlanEstimator";
import { HomeEquipmentGrid } from "@/components/HomeEquipmentGrid";
import type { GuardViewMode } from "@/components/ReferenceGuardModel";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<{ view?: string }>;
}) {
  const sp = searchParams ? await searchParams : undefined;
  const viewMode: GuardViewMode =
    sp?.view === "side" ||
    sp?.view === "face" ||
    sp?.view === "hand-relaxed-front" ||
    sp?.view === "hand-relaxed-side" ||
    sp?.view === "hand-cam-front" ||
    sp?.view === "hand-cam-side"
      ? sp.view
      : "front";

  const services = await prisma.service.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  const plannerServices = services
    .filter((s) =>
      [
        "4mp-ip-bullet-cctv",
        "4g-ptz-dome-camera",
        "solar-4g-camera-pole",
        "site-wifi-4g-5g-router",
      ].includes(s.slug)
    )
    .map((s) => ({
      id: s.id,
      slug: s.slug,
      name: s.name,
      baseMonthlyRate: s.baseMonthlyRate,
      cameraFovDeg: s.cameraFovDeg,
    }));

  const bulletCam =
    services.find((s) => s.slug === "4mp-ip-bullet-cctv") ??
    services.find((s) => s.category === "CCTV");
  const wifiRouter =
    services.find((s) => s.slug === "site-wifi-4g-5g-router") ??
    services.find((s) => s.category === "CONNECTIVITY");

  const equipmentInfo = {
    cameraName: bulletCam?.name ?? "4MP Weatherproof Bullet CCTV",
    cameraRent: bulletCam?.baseMonthlyRate ?? 1450,
    routerName: wifiRouter?.name ?? "Industrial 4G/5G Site WiFi Unit",
    routerRent: wifiRouter?.baseMonthlyRate ?? 2400,
  };

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: siteConfig.companyName,
    description: `Rent cameras, solar poles and site WiFi${
      siteConfig.serviceArea ? ` in ${siteConfig.serviceArea}` : ""
    }.`,
    url: siteConfig.siteUrl,
  };
  if (siteConfig.phone) jsonLd.telephone = siteConfig.phone;
  if (siteConfig.email) jsonLd.email = siteConfig.email;
  if (siteConfig.address || siteConfig.city) {
    jsonLd.address = {
      "@type": "PostalAddress",
      ...(siteConfig.address ? { streetAddress: siteConfig.address } : {}),
      ...(siteConfig.city ? { addressLocality: siteConfig.city } : {}),
      addressCountry: "IN",
    };
  }
  if (siteConfig.serviceArea) jsonLd.areaServed = siteConfig.serviceArea;

  const homeServices = services.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    category: s.category,
    shortDesc: s.shortDesc,
    unitLabel: s.unitLabel,
    baseMonthlyRate: s.baseMonthlyRate,
    modelUrl: s.modelUrl,
    specsJson: (s.specsJson ?? {}) as Record<string, string>,
  }));

  return (
    <div className="min-h-screen bg-[#050a12] text-white flex flex-col">
      <link
        rel="preload"
        href="/models/character.glb"
        as="fetch"
        crossOrigin="anonymous"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <PublicHeader />
      <NightHero equipment={equipmentInfo} viewMode={viewMode} />

      <main className="flex-1">
        <SitePlanEstimator services={plannerServices}>
          <HomeEquipmentGrid services={homeServices} />
        </SitePlanEstimator>
      </main>

      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

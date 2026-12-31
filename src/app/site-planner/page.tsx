import { prisma } from "@/lib/prisma";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { SitePlannerClient } from "@/components/three/SitePlannerClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "3D Construction Site Security Planner",
  description:
    "Place and rotate CCTV cameras and 4G/5G WiFi units on a 3D construction site to inspect coverage cones, blind spots, and night mode.",
};

export default async function SitePlannerPage() {
  const services = await prisma.service.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      category: true,
      baseMonthlyRate: true,
      modelUrl: true,
      cameraFovDeg: true,
      cameraRangeMeters: true,
      wifiRangeMeters: true,
    },
  });

  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-10">
        <div className="mx-auto max-w-[1240px] px-6">
          <div className="mb-6 border-b border-white/15 pb-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Interactive Site Demo
            </p>
            <h1 className="mt-1 font-anton text-4xl tracking-tight text-white">
              3D Construction Site Planner
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-white/75">
              Place cameras and WiFi units around the gate, material shed, site office, and
              tower crane. Inspect coverage cones, blind spots, and Day/Night visibility.
            </p>
          </div>

          <SitePlannerClient deviceTypes={services} />
        </div>
      </main>
      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

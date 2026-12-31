"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { Box, X } from "lucide-react";
import { formatInr } from "@/lib/pricing";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";

const ProductViewer3D = dynamic(
  () => import("@/components/three/ProductViewer3D").then((m) => m.ProductViewer3D),
  { ssr: false }
);

export interface HomeServiceItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortDesc: string;
  unitLabel: string;
  baseMonthlyRate: number;
  modelUrl: string | null;
  specsJson: Record<string, string>;
}

const FILTERS = [
  { id: "ALL", label: "All" },
  { id: "CCTV", label: "Cameras" },
  { id: "CONNECTIVITY", label: "Internet" },
  { id: "SOLAR_POLE", label: "Power" },
  { id: "ALARM", label: "Alarms" },
  { id: "ACCESS_CONTROL", label: "Access" },
] as const;

export function HomeEquipmentGrid({
  services,
}: {
  services: HomeServiceItem[];
}) {
  const [filter, setFilter] = useState<string>("ALL");
  const [open3DSlug, setOpen3DSlug] = useState<string | null>(null);

  const visible =
    filter === "ALL"
      ? services
      : services.filter((s) => s.category === filter);

  return (
    <section className="mx-auto max-w-[1240px] px-6 pt-20">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-white">
            What you can rent
          </h2>
          <p className="mt-2 text-sm text-white/75">
            All active equipment from our yard. Click Preview 3D to inspect any unit.
          </p>
        </div>
        <Link
          href="/services"
          className="text-sm font-semibold text-[var(--accent)] underline"
        >
          View full catalog &amp; packages
        </Link>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wide border transition-colors cursor-pointer ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[#050a12]"
                  : "border-white/20 bg-[#0b1626] text-white hover:border-[var(--accent)]"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((svc) => {
          const specEntries = Object.entries(svc.specsJson ?? {}).slice(0, 2);
          const isOpen = open3DSlug === svc.slug;
          return (
            <Card key={svc.id} className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                    {svc.category.replace("_", " ")}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpen3DSlug(isOpen ? null : svc.slug)}
                    className="inline-flex items-center gap-1 border border-white/20 bg-[#050a12] px-2.5 py-1 text-[11px] font-semibold text-white hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    {isOpen ? (
                      <>
                        <X className="h-3 w-3" /> Close 3D
                      </>
                    ) : (
                      <>
                        <Box className="h-3 w-3 text-[var(--accent)]" /> Preview 3D
                      </>
                    )}
                  </button>
                </div>

                <h3 className="mt-3 text-xl font-bold text-white">
                  <Link href={`/services/${svc.slug}`} className="hover:text-[var(--accent)]">
                    {svc.name}
                  </Link>
                </h3>
                <p className="mt-1.5 text-sm text-white/75">{svc.shortDesc}</p>

                {isOpen && (
                  <div className="mt-4">
                    <ProductViewer3D
                      name={svc.name}
                      category={svc.category}
                      slug={svc.slug}
                      modelUrl={svc.modelUrl}
                    />
                  </div>
                )}

                {specEntries.length > 0 && (
                  <dl className="mt-4 space-y-1.5 border-t border-white/15 pt-3 text-xs">
                    {specEntries.map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-2">
                        <dt className="font-mono uppercase text-white/55">{k}</dt>
                        <dd className="font-medium text-white text-right">{String(v)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4">
                <div>
                  <span className="font-mono text-xl font-bold text-[var(--accent)]">
                    {formatInr(svc.baseMonthlyRate)}
                  </span>
                  <span className="ml-1 text-xs text-white/60">/ {svc.unitLabel}</span>
                </div>
                <LinkButton href="/quote" variant="primary" className="px-4 py-2 text-xs">
                  Get quote
                </LinkButton>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

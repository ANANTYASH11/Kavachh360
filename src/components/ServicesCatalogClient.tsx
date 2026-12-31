"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, GitCompare, Search } from "lucide-react";
import { formatInr } from "@/lib/pricing";
import { AddToCartButton } from "@/components/AddToCartButton";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";

export interface CatalogServiceItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortDesc: string;
  unitLabel: string;
  baseMonthlyRate: number;
  setupFee: number;
  specsJson: Record<string, string>;
}

const CATEGORIES = [
  { id: "ALL", label: "All Equipment" },
  { id: "CCTV", label: "Cameras" },
  { id: "CONNECTIVITY", label: "Internet & WiFi" },
  { id: "SOLAR_POLE", label: "Solar Poles" },
  { id: "ALARM", label: "Alarms" },
  { id: "ACCESS_CONTROL", label: "Access Control" },
  { id: "SERVICE", label: "Monitoring" },
];

export function ServicesCatalogClient({
  services,
}: {
  services: CatalogServiceItem[];
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">("featured");
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = services.filter((s) => {
      if (category !== "ALL" && s.category !== category) return false;
      if (!q) return true;
      const specText = Object.values(s.specsJson || {}).join(" ").toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.shortDesc.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        specText.includes(q)
      );
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.baseMonthlyRate - b.baseMonthlyRate);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.baseMonthlyRate - a.baseMonthlyRate);
    }
    return list;
  }, [services, query, category, sortBy]);

  function toggleCompare(slug: string) {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 3) return [...prev.slice(1), slug];
      return [...prev, slug];
    });
  }

  return (
    <div className="mt-8 space-y-6">
      {/* Search & Sort Bar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search cameras, solar pole, 4G router, IP67..."
            className="w-full border border-white/20 bg-[#0b1626] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-[#E0A526] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "featured" | "price-asc" | "price-desc")
            }
            aria-label="Sort equipment"
            className="border border-white/20 bg-[#0b1626] px-3 py-2.5 text-xs font-medium text-white focus:border-[#E0A526] focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Rent: Low to High</option>
            <option value="price-desc">Rent: High to Low</option>
          </select>

          {compareSlugs.length >= 2 && (
            <Link
              href={`/compare?slugs=${encodeURIComponent(compareSlugs.join(","))}`}
              className="inline-flex items-center gap-1.5 bg-[#E0A526] px-4 py-2.5 text-xs font-bold text-[#050a12]"
            >
              <GitCompare className="h-4 w-4" />
              Compare ({compareSlugs.length})
            </Link>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              category === cat.id
                ? "border-[#E0A526] bg-[#E0A526] text-[#050a12]"
                : "border-white/20 bg-[#0b1626] text-white/80 hover:border-[#E0A526]"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="border border-white/15 bg-[#0b1626] p-8 text-center text-sm text-white/70">
          No equipment matched &ldquo;{query}&rdquo;. Try clearing your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((svc) => {
            const specs = svc.specsJson ?? {};
            const isCompared = compareSlugs.includes(svc.slug);
            return (
              <Card key={svc.id} className="flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
                      {svc.category.replace("_", " ")}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-xs text-white/70 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isCompared}
                        onChange={() => toggleCompare(svc.slug)}
                        className="accent-[#E0A526]"
                      />
                      Compare
                    </label>
                  </div>
                  <h2 className="mt-3 text-xl font-bold text-white">{svc.name}</h2>
                  <p className="mt-2 text-sm text-white/75">{svc.shortDesc}</p>

                  <dl className="mt-4 space-y-1.5 border-t border-white/15 pt-4 text-xs">
                    {Object.entries(specs)
                      .slice(0, 3)
                      .map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-2">
                          <dt className="font-mono uppercase text-white/60">{k}</dt>
                          <dd className="font-medium text-white text-right">{String(v)}</dd>
                        </div>
                      ))}
                  </dl>
                </div>

                <div className="mt-6 space-y-3 border-t border-white/15 pt-4">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="font-mono text-xl font-bold text-[#E0A526]">
                        {formatInr(svc.baseMonthlyRate)}
                      </span>
                      <span className="ml-1 text-xs text-white/60">/ {svc.unitLabel}</span>
                    </div>
                    <span className="font-mono text-[11px] text-white/60">
                      Setup: {svc.setupFee > 0 ? formatInr(svc.setupFee) : "Included"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <AddToCartButton
                      item={{
                        serviceId: svc.id,
                        slug: svc.slug,
                        name: svc.name,
                        category: svc.category,
                        baseMonthlyRate: svc.baseMonthlyRate,
                        setupFee: svc.setupFee,
                        unitLabel: svc.unitLabel,
                      }}
                    />
                    <LinkButton
                      href={`/services/${svc.slug}`}
                      variant="outline"
                      className="px-3 py-2 text-xs justify-center"
                    >
                      3D &amp; Specs <ArrowRight className="h-3.5 w-3.5" />
                    </LinkButton>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

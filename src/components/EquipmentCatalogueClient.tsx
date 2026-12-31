"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Filter,
  GitCompare,
  LayoutGrid,
  List,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { formatInr } from "@/lib/pricing";
import { useCart } from "@/context/CartContext";
import { Card } from "@/components/ui/Card";

export interface EquipmentCatalogItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortDesc: string;
  unitLabel: string;
  baseMonthlyRate: number;
  setupFee: number;
  depositAmount: number;
  imageUrl: string;
  specsJson: Record<string, string>;
  availableCount: number;
  inStock: boolean;
  orderCount: number;
}

const PAGE_SIZE = 6;

const CATEGORY_LABELS: Record<string, string> = {
  CCTV: "CCTV Cameras",
  CONNECTIVITY: "Internet & WiFi",
  SOLAR_POLE: "Solar Poles",
  ALARM: "Intrusion Alarms",
  ACCESS_CONTROL: "Access Control",
  SERVICE: "Monitoring & SLA",
};

export function EquipmentCatalogueClient({
  items,
}: {
  items: EquipmentCatalogItem[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { items: cartItems, addItem, updateQuantity } = useCart();

  // Read initial state from shareable URL params
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [category, setCategory] = useState(searchParams.get("cat") ?? "");
  const [maxRent, setMaxRent] = useState(Number(searchParams.get("maxRent") ?? "0"));
  const [resolution, setResolution] = useState(searchParams.get("res") ?? "");
  const [nightVision, setNightVision] = useState(searchParams.get("nv") ?? "");
  const [power, setPower] = useState(searchParams.get("power") ?? "");
  const [connectivity, setConnectivity] = useState(searchParams.get("conn") ?? "");
  const [onlyAvailable, setOnlyAvailable] = useState(searchParams.get("avail") === "1");
  const [sortBy, setSortBy] = useState(searchParams.get("sort") ?? "featured");
  const [view, setView] = useState<"grid" | "list">(
    searchParams.get("view") === "list" ? "list" : "grid"
  );
  const [page, setPage] = useState(Math.max(1, Number(searchParams.get("page") ?? "1")));
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);

  // Sync URL query params for shareable filter links
  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category) params.set("cat", category);
    if (maxRent > 0) params.set("maxRent", String(maxRent));
    if (resolution) params.set("res", resolution);
    if (nightVision) params.set("nv", nightVision);
    if (power) params.set("power", power);
    if (connectivity) params.set("conn", connectivity);
    if (onlyAvailable) params.set("avail", "1");
    if (sortBy !== "featured") params.set("sort", sortBy);
    if (view !== "grid") params.set("view", view);
    if (page > 1) params.set("page", String(page));

    const qs = params.toString();
    const nextUrl = qs ? `${pathname}?${qs}` : pathname;
    router.replace(nextUrl, { scroll: false });
  }, [
    query,
    category,
    maxRent,
    resolution,
    nightVision,
    power,
    connectivity,
    onlyAvailable,
    sortBy,
    view,
    page,
    pathname,
    router,
  ]);

  // Dynamic filter options derived from DB
  const filterOptions = useMemo(() => {
    const cats = Array.from(new Set(items.map((i) => i.category)));
    const resolutions = Array.from(
      new Set(items.map((i) => i.specsJson.resolution).filter((v) => v && !v.startsWith("N/A")))
    );
    const nightVisions = Array.from(
      new Set(items.map((i) => i.specsJson.nightVision).filter((v) => v && v !== "N/A"))
    );
    const powers = Array.from(
      new Set(items.map((i) => i.specsJson.power).filter(Boolean))
    );
    const conns = Array.from(
      new Set(items.map((i) => i.specsJson.connectivity).filter(Boolean))
    );
    return { cats, resolutions, nightVisions, powers, conns };
  }, [items]);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return items
      .filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q) ||
          i.shortDesc.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [items, query]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (category && item.category !== category) return false;
      if (maxRent > 0 && item.baseMonthlyRate > maxRent) return false;
      if (resolution && item.specsJson.resolution !== resolution) return false;
      if (nightVision && item.specsJson.nightVision !== nightVision) return false;
      if (power && item.specsJson.power !== power) return false;
      if (connectivity && item.specsJson.connectivity !== connectivity) return false;
      if (onlyAvailable && !item.inStock) return false;
      if (q) {
        const specText = Object.values(item.specsJson).join(" ").toLowerCase();
        const match =
          item.name.toLowerCase().includes(q) ||
          item.shortDesc.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          specText.includes(q);
        if (!match) return false;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.baseMonthlyRate - b.baseMonthlyRate);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.baseMonthlyRate - a.baseMonthlyRate);
    }
    if (sortBy === "popular") {
      return [...list].sort((a, b) => b.orderCount - a.orderCount);
    }
    return list;
  }, [
    items,
    query,
    category,
    maxRent,
    resolution,
    nightVision,
    power,
    connectivity,
    onlyAvailable,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function clearAllFilters() {
    setQuery("");
    setCategory("");
    setMaxRent(0);
    setResolution("");
    setNightVision("");
    setPower("");
    setConnectivity("");
    setOnlyAvailable(false);
    setPage(1);
  }

  function toggleCompare(slug: string) {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 3) return [...prev.slice(1), slug];
      return [...prev, slug];
    });
  }

  const activeChips: { label: string; clear: () => void }[] = [];
  if (query.trim()) activeChips.push({ label: `Search: "${query.trim()}"`, clear: () => { setQuery(""); setPage(1); } });
  if (category) activeChips.push({ label: CATEGORY_LABELS[category] ?? category, clear: () => { setCategory(""); setPage(1); } });
  if (maxRent > 0) activeChips.push({ label: `Rent ≤ ${formatInr(maxRent)}`, clear: () => { setMaxRent(0); setPage(1); } });
  if (resolution) activeChips.push({ label: `Res: ${resolution}`, clear: () => { setResolution(""); setPage(1); } });
  if (nightVision) activeChips.push({ label: `NV: ${nightVision}`, clear: () => { setNightVision(""); setPage(1); } });
  if (power) activeChips.push({ label: `Power: ${power}`, clear: () => { setPower(""); setPage(1); } });
  if (connectivity) activeChips.push({ label: `Conn: ${connectivity}`, clear: () => { setConnectivity(""); setPage(1); } });
  if (onlyAvailable) activeChips.push({ label: "In Stock Only", clear: () => { setOnlyAvailable(false); setPage(1); } });

  const filterControls = (
    <div className="space-y-5 text-xs">
      <div className="flex items-center justify-between border-b border-white/15 pb-3">
        <span className="flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider text-[#E0A526]">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters
        </span>
        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-white/70 hover:text-[#E0A526] underline cursor-pointer"
          >
            Reset all
          </button>
        )}
      </div>

      {/* Category */}
      <div>
        <p className="font-mono uppercase text-white/60 mb-2">Category</p>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => { setCategory(""); setPage(1); }}
            className={`block w-full text-left px-2.5 py-1.5 border ${
              !category ? "border-[#E0A526] bg-[#E0A526]/15 text-[#E0A526] font-bold" : "border-transparent text-white/80 hover:bg-white/5"
            } cursor-pointer`}
          >
            All Equipment
          </button>
          {filterOptions.cats.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => { setCategory(c); setPage(1); }}
              className={`block w-full text-left px-2.5 py-1.5 border ${
                category === c ? "border-[#E0A526] bg-[#E0A526]/15 text-[#E0A526] font-bold" : "border-transparent text-white/80 hover:bg-white/5"
              } cursor-pointer`}
            >
              {CATEGORY_LABELS[c] ?? c}
            </button>
          ))}
        </div>
      </div>

      {/* Monthly Rent */}
      <div>
        <p className="font-mono uppercase text-white/60 mb-2">Max Monthly Rent</p>
        <select
          value={maxRent}
          onChange={(e) => { setMaxRent(Number(e.target.value)); setPage(1); }}
          className="w-full border border-white/20 bg-[#050a12] px-2.5 py-2 text-white"
        >
          <option value={0}>Any Budget</option>
          <option value={2000}>Up to ₹2,000 / mo</option>
          <option value={3000}>Up to ₹3,000 / mo</option>
          <option value={4000}>Up to ₹4,000 / mo</option>
          <option value={5000}>Up to ₹5,000 / mo</option>
        </select>
      </div>

      {/* Resolution */}
      {filterOptions.resolutions.length > 0 && (
        <div>
          <p className="font-mono uppercase text-white/60 mb-2">Resolution</p>
          <select
            value={resolution}
            onChange={(e) => { setResolution(e.target.value); setPage(1); }}
            className="w-full border border-white/20 bg-[#050a12] px-2.5 py-2 text-white"
          >
            <option value="">Any Resolution</option>
            {filterOptions.resolutions.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      )}

      {/* Night Vision Range */}
      {filterOptions.nightVisions.length > 0 && (
        <div>
          <p className="font-mono uppercase text-white/60 mb-2">Night Vision Range</p>
          <select
            value={nightVision}
            onChange={(e) => { setNightVision(e.target.value); setPage(1); }}
            className="w-full border border-white/20 bg-[#050a12] px-2.5 py-2 text-white"
          >
            <option value="">Any Range</option>
            {filterOptions.nightVisions.map((nv) => (
              <option key={nv} value={nv}>{nv}</option>
            ))}
          </select>
        </div>
      )}

      {/* Power Source */}
      {filterOptions.powers.length > 0 && (
        <div>
          <p className="font-mono uppercase text-white/60 mb-2">Power Source</p>
          <select
            value={power}
            onChange={(e) => { setPower(e.target.value); setPage(1); }}
            className="w-full border border-white/20 bg-[#050a12] px-2.5 py-2 text-white"
          >
            <option value="">Any Power Source</option>
            {filterOptions.powers.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      )}

      {/* Connectivity */}
      {filterOptions.conns.length > 0 && (
        <div>
          <p className="font-mono uppercase text-white/60 mb-2">Connectivity</p>
          <select
            value={connectivity}
            onChange={(e) => { setConnectivity(e.target.value); setPage(1); }}
            className="w-full border border-white/20 bg-[#050a12] px-2.5 py-2 text-white"
          >
            <option value="">Any Connectivity</option>
            {filterOptions.conns.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      )}

      {/* Availability */}
      <label className="flex items-center gap-2 pt-2 border-t border-white/15 cursor-pointer">
        <input
          type="checkbox"
          checked={onlyAvailable}
          onChange={(e) => { setOnlyAvailable(e.target.checked); setPage(1); }}
          className="accent-[#E0A526]"
        />
        <span className="text-white/85 font-medium">Available in stock now</span>
      </label>
    </div>
  );

  return (
    <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block lg:col-span-3">
        <div className="sticky top-20 border border-white/15 bg-[#0b1626] p-5">
          {filterControls}
        </div>
      </aside>

      {/* Main Column */}
      <div className="lg:col-span-9 space-y-5">
        {/* Top Bar */}
        <div className="flex flex-col gap-3 border border-white/15 bg-[#0b1626] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Search with Suggestions */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
              <input
                type="search"
                value={query}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                  setShowSuggestions(true);
                }}
                placeholder="Search CCTV, solar pole, 4G router, night vision..."
                className="w-full border border-white/20 bg-[#050a12] pl-9 pr-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#E0A526] focus:outline-none"
              />
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-30 mt-1 border border-white/20 bg-[#050a12] shadow-xl">
                  {suggestions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onMouseDown={() => {
                        setQuery(s.name);
                        setShowSuggestions(false);
                        setPage(1);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-[#0b1626] cursor-pointer"
                    >
                      <span className="font-medium text-white">{s.name}</span>
                      <span className="font-mono text-[#E0A526]">{formatInr(s.baseMonthlyRate)}/mo</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex items-center gap-1.5 border border-white/25 bg-[#050a12] px-3 py-2 text-xs font-semibold text-white lg:hidden cursor-pointer"
              >
                <Filter className="h-3.5 w-3.5 text-[#E0A526]" />
                Filters
              </button>

              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
                aria-label="Sort products"
                className="border border-white/20 bg-[#050a12] px-3 py-2 text-xs font-medium text-white"
              >
                <option value="featured">Sort: Featured</option>
                <option value="popular">Sort: Popularity (Orders)</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>

              <div className="inline-flex border border-white/20 bg-[#050a12]">
                <button
                  type="button"
                  onClick={() => setView("grid")}
                  aria-label="Grid view"
                  className={`p-2 cursor-pointer ${view === "grid" ? "bg-[#E0A526] text-[#050a12]" : "text-white/70"}`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setView("list")}
                  aria-label="List view"
                  className={`p-2 cursor-pointer ${view === "list" ? "bg-[#E0A526] text-[#050a12]" : "text-white/70"}`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Result Count + Active Filter Chips */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-white/70">
              Showing {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} products
            </span>

            {compareSlugs.length >= 2 && (
              <Link
                href={`/compare?slugs=${encodeURIComponent(compareSlugs.join(","))}`}
                className="inline-flex items-center gap-1.5 bg-[#E0A526] px-3 py-1.5 font-bold text-[#050a12]"
              >
                <GitCompare className="h-3.5 w-3.5" />
                Compare ({compareSlugs.length})
              </Link>
            )}
          </div>

          {activeChips.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1.5 border border-[#E0A526]/60 bg-[#E0A526]/10 px-2.5 py-1 text-xs font-medium text-[#E0A526] cursor-pointer"
                >
                  {chip.label}
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Empty State or Product Grid/List */}
        {paginated.length === 0 ? (
          <Card className="p-10 text-center space-y-3">
            <p className="text-base font-bold text-white">No equipment matches these filters.</p>
            <p className="text-sm text-white/65">
              Try widening your budget or clearing one of the spec filters.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-2 bg-[#E0A526] px-5 py-2.5 text-xs font-bold text-[#050a12] cursor-pointer"
            >
              Clear all filters
            </button>
          </Card>
        ) : (
          <div
            className={
              view === "grid"
                ? "grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
                : "space-y-4"
            }
          >
            {paginated.map((item) => {
              const topSpecs = Object.entries(item.specsJson).slice(0, 3);
              const isCompared = compareSlugs.includes(item.slug);
              const inCartQty =
                cartItems.find((ci) => ci.slug === item.slug)?.quantity ?? 0;
              return (
                <Card
                  key={item.id}
                  className={`overflow-hidden flex ${
                    view === "list" ? "flex-col sm:flex-row" : "flex-col justify-between"
                  }`}
                >
                  <Link
                    href={`/equipment/${item.slug}`}
                    className={`block bg-[#050a12] border-b border-white/10 ${
                      view === "list" ? "sm:w-60 sm:border-b-0 sm:border-r shrink-0" : ""
                    }`}
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      loading="lazy"
                      className="h-44 w-full object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold uppercase text-[#E0A526]">
                          {CATEGORY_LABELS[item.category] ?? item.category}
                        </span>
                        <span
                          className={`font-mono text-[11px] px-2 py-0.5 border ${
                            item.inStock
                              ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300"
                              : "border-red-500/40 bg-red-950/40 text-red-300"
                          }`}
                        >
                          {item.inStock
                            ? item.category === "SERVICE"
                              ? "Available"
                              : `${item.availableCount} in stock`
                            : "Booked"}
                        </span>
                      </div>

                      <Link
                        href={`/equipment/${item.slug}`}
                        className="mt-2 block text-lg font-bold text-white hover:text-[#E0A526]"
                      >
                        {item.name}
                      </Link>

                      <dl className="mt-3 space-y-1 border-t border-white/10 pt-3 text-xs">
                        {topSpecs.map(([k, v]) => (
                          <div key={k} className="flex justify-between gap-2">
                            <dt className="font-mono uppercase text-white/55">{k}</dt>
                            <dd className="text-right text-white/90 truncate">{String(v)}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>

                    <div className="mt-4 border-t border-white/10 pt-3 space-y-3">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="font-mono text-xl font-bold text-[#E0A526]">
                            {formatInr(item.baseMonthlyRate)}
                          </span>
                          <span className="text-xs text-white/60"> / mo</span>
                        </div>
                        <span className="font-mono text-xs text-white/65">
                          Deposit: {item.depositAmount > 0 ? formatInr(item.depositAmount) : "₹0"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        {inCartQty > 0 ? (
                          <div className="flex-1 inline-flex items-center justify-between border border-[#E0A526] bg-[#E0A526] text-[#050a12] font-bold text-xs">
                            <button
                              type="button"
                              aria-label={`Decrease ${item.name} quantity`}
                              onClick={() => updateQuantity(item.slug, inCartQty - 1)}
                              className="px-3 py-2 hover:bg-black/10 cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="font-mono px-2">
                              {inCartQty} added
                            </span>
                            <button
                              type="button"
                              aria-label={`Add 1 more ${item.name}`}
                              onClick={() =>
                                addItem({
                                  serviceId: item.id,
                                  slug: item.slug,
                                  name: item.name,
                                  category: item.category,
                                  baseMonthlyRate: item.baseMonthlyRate,
                                  setupFee: item.setupFee,
                                  depositAmount: item.depositAmount,
                                  unitLabel: item.unitLabel,
                                })
                              }
                              className="inline-flex items-center justify-center px-3 py-2 hover:bg-black/10 cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              addItem({
                                serviceId: item.id,
                                slug: item.slug,
                                name: item.name,
                                category: item.category,
                                baseMonthlyRate: item.baseMonthlyRate,
                                setupFee: item.setupFee,
                                depositAmount: item.depositAmount,
                                unitLabel: item.unitLabel,
                              })
                            }
                            className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#E0A526] px-3 py-2 text-xs font-bold text-[#050a12] hover:brightness-95 cursor-pointer"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                            Add to rental
                          </button>
                        )}
                        <label className="inline-flex items-center gap-1.5 border border-white/20 px-2.5 py-2 text-xs text-white/80 cursor-pointer hover:border-[#E0A526]">
                          <input
                            type="checkbox"
                            checked={isCompared}
                            onChange={() => toggleCompare(item.slug)}
                            className="accent-[#E0A526]"
                          />
                          Compare
                        </label>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-4">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              className="border border-white/20 bg-[#0b1626] px-3 py-1.5 text-xs text-white disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n)}
                className={`border px-3 py-1.5 font-mono text-xs cursor-pointer ${
                  n === safePage
                    ? "border-[#E0A526] bg-[#E0A526] text-[#050a12] font-bold"
                    : "border-white/20 bg-[#0b1626] text-white"
                }`}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(safePage + 1)}
              className="border border-white/20 bg-[#0b1626] px-3 py-1.5 text-xs text-white disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Mobile Bottom Sheet Filters */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70 lg:hidden">
          <div className="max-h-[82vh] overflow-y-auto border-t border-white/20 bg-[#0b1626] p-5">
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="inline-flex items-center gap-1 border border-white/20 px-3 py-1 text-xs text-white"
              >
                Done <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {filterControls}
          </div>
        </div>
      )}
    </div>
  );
}

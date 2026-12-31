"use client";

import { useState } from "react";
import { Box, Calendar, CheckCircle2, Image as ImageIcon, Minus, Plus, ShoppingCart } from "lucide-react";
import { formatInr } from "@/lib/pricing";
import { useCart } from "@/context/CartContext";
import { ProductViewer3D } from "@/components/three/ProductViewer3D";

export interface ProductDetailData {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortDesc: string;
  description: string;
  unitLabel: string;
  baseMonthlyRate: number;
  setupFee: number;
  depositAmount: number;
  modelUrl: string | null;
  glbModelUrl: string | null;
  imageUrl: string;
  galleryImages: string[];
  specs: Record<string, string>;
  boxContents: string[];
  faqs: { q: string; a: string }[];
  durationDiscounts: Record<string, number>;
  termsSummary: string;
  cameraRangeMeters: number | null;
  cameraFovDeg: number | null;
}

const DURATIONS = [1, 3, 6, 12];

function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function EquipmentDetailClient({
  product,
}: {
  product: ProductDetailData;
}) {
  const { addItem } = useCart();
  const [mediaMode, setMediaMode] = useState<"gallery" | "3d">("gallery");
  const [activeImage, setActiveImage] = useState(
    product.galleryImages[0] || product.imageUrl
  );

  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const [durationMonths, setDurationMonths] = useState<number>(3);
  const [quantity, setQuantity] = useState<number>(1);
  const [startDate, setStartDate] = useState<string>(tomorrow);

  const discountPct = Number(product.durationDiscounts[String(durationMonths)] ?? 0);
  const discountedUnitMonthly = Math.round(
    product.baseMonthlyRate * (1 - discountPct / 100)
  );
  const monthlySubtotal = discountedUnitMonthly * quantity;
  const setupTotal = product.setupFee * quantity;
  const gstAmount = Math.round((monthlySubtotal + setupTotal) * 0.18);
  const depositTotal = product.depositAmount * quantity;
  const firstMonthTotalWithDeposit =
    monthlySubtotal + setupTotal + gstAmount + depositTotal;

  function handleAddToRental() {
    const endDate = addMonths(startDate, durationMonths);
    addItem(
      {
        serviceId: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category,
        baseMonthlyRate: product.baseMonthlyRate,
        setupFee: product.setupFee,
        depositAmount: product.depositAmount,
        durationMonths,
        durationDiscountPct: discountPct,
        unitLabel: product.unitLabel,
      },
      quantity,
      { startDate, endDate }
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Gallery + 3D View */}
      <div className="lg:col-span-6 space-y-4">
        <div className="border border-white/15 bg-[#0b1626] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="font-mono text-xs uppercase text-[#E0A526]">
              {product.category.replace("_", " ")}
            </span>
            <div className="inline-flex border border-white/20 bg-[#050a12]">
              <button
                type="button"
                onClick={() => setMediaMode("gallery")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  mediaMode === "gallery"
                    ? "bg-[#E0A526] text-[#050a12]"
                    : "text-white/75"
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Photos
              </button>
              <button
                type="button"
                onClick={() => setMediaMode("3d")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  mediaMode === "3d"
                    ? "bg-[#E0A526] text-[#050a12]"
                    : "text-white/75"
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                3D View
              </button>
            </div>
          </div>

          {mediaMode === "gallery" ? (
            <div className="space-y-3">
              <div className="overflow-hidden border border-white/10 bg-[#050a12]">
                <img
                  src={activeImage}
                  alt={product.name}
                  loading="lazy"
                  className="h-[340px] w-full object-contain sm:h-[380px]"
                />
              </div>
              {product.galleryImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto">
                  {product.galleryImages.map((img) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => setActiveImage(img)}
                      className={`border p-1 cursor-pointer ${
                        activeImage === img ? "border-[#E0A526]" : "border-white/15"
                      }`}
                    >
                      <img
                        src={img}
                        alt={product.name}
                        loading="lazy"
                        className="h-14 w-20 object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <ProductViewer3D
              slug={product.slug}
              name={product.name}
              category={product.category}
              modelUrl={product.modelUrl || product.glbModelUrl}
            />
          )}
        </div>

        {/* What's in the box */}
        {product.boxContents.length > 0 && (
          <div className="border border-white/15 bg-[#0b1626] p-5">
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              What&rsquo;s in the Box
            </h2>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-white/85">
              {product.boxContents.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#E0A526]" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Right: Rental Configurator + Live Total */}
      <div className="lg:col-span-6 space-y-6">
        <div className="border border-white/15 bg-[#0b1626] p-6 space-y-5">
          <div>
            <h1 className="font-anton text-3xl sm:text-4xl text-white">
              {product.name}
            </h1>
            <p className="mt-2 text-sm text-white/75">{product.description}</p>
          </div>

          {/* Duration Choice */}
          <div>
            <label className="block font-mono text-xs uppercase text-white/65 mb-2">
              Rental Duration
            </label>
            <div className="grid grid-cols-4 gap-2">
              {DURATIONS.map((m) => {
                const disc = Number(product.durationDiscounts[String(m)] ?? 0);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDurationMonths(m)}
                    className={`border py-2.5 text-center text-xs font-bold cursor-pointer ${
                      durationMonths === m
                        ? "border-[#E0A526] bg-[#E0A526] text-[#050a12]"
                        : "border-white/20 bg-[#050a12] text-white hover:border-[#E0A526]"
                    }`}
                  >
                    <div>{m} mo</div>
                    {disc > 0 && (
                      <div className="text-[10px] opacity-85">Save {disc}%</div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Start Date */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-xs uppercase text-white/65 mb-2">
                Quantity
              </label>
              <div className="inline-flex w-full items-center justify-between border border-white/20 bg-[#050a12] px-3 py-2">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-1 text-white/80 hover:text-[#E0A526] cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="font-mono text-sm font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(25, q + 1))}
                  className="p-1 text-white/80 hover:text-[#E0A526] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1 font-mono text-xs uppercase text-white/65 mb-2">
                <Calendar className="h-3.5 w-3.5 text-[#E0A526]" />
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                min={tomorrow}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border border-white/20 bg-[#050a12] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          {/* Live Total with GST & Deposit */}
          <div className="border border-white/15 bg-[#050a12] p-4 space-y-2 text-xs">
            <div className="flex justify-between text-white/80">
              <span>
                Monthly Rent ({quantity}× {formatInr(discountedUnitMonthly)}
                {discountPct > 0 ? ` · ${discountPct}% off` : ""})
              </span>
              <span className="font-mono">{formatInr(monthlySubtotal)}</span>
            </div>
            <div className="flex justify-between text-white/80">
              <span>Installation / Setup Fee</span>
              <span className="font-mono">
                {setupTotal > 0 ? formatInr(setupTotal) : "Included"}
              </span>
            </div>
            <div className="flex justify-between text-white/80">
              <span>GST (18% on Rent + Setup)</span>
              <span className="font-mono">{formatInr(gstAmount)}</span>
            </div>
            <div className="flex justify-between text-white/80">
              <span>Refundable Security Deposit</span>
              <span className="font-mono">{formatInr(depositTotal)}</span>
            </div>
            <div className="flex justify-between border-t border-white/15 pt-2 text-sm font-bold text-white">
              <span>First Month Total (incl. GST &amp; Deposit)</span>
              <span className="font-mono text-[#E0A526]">
                {formatInr(firstMonthTotalWithDeposit)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddToRental}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#E0A526] py-3.5 text-sm font-bold text-[#050a12] hover:brightness-95 cursor-pointer"
          >
            <ShoppingCart className="h-4 w-4" />
            Add to rental ({formatInr(firstMonthTotalWithDeposit)})
          </button>
        </div>

        {/* Full Specs */}
        <div className="border border-white/15 bg-[#0b1626] p-6">
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#E0A526]">
            Full Technical Specifications
          </h2>
          <dl className="mt-3 divide-y divide-white/10 text-xs">
            {Object.entries(product.specs).map(([k, v]) => (
              <div key={k} className="grid grid-cols-3 gap-3 py-2.5">
                <dt className="font-mono uppercase text-white/60">{k}</dt>
                <dd className="col-span-2 font-medium text-white">{String(v)}</dd>
              </div>
            ))}
            {product.cameraRangeMeters && (
              <div className="grid grid-cols-3 gap-3 py-2.5">
                <dt className="font-mono uppercase text-white/60">Coverage</dt>
                <dd className="col-span-2 font-medium text-white">
                  {product.cameraRangeMeters}m range · {product.cameraFovDeg ?? 85}° FOV
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* Terms & FAQs */}
        <div className="border border-white/15 bg-[#0b1626] p-6 space-y-4">
          {product.termsSummary && (
            <div>
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#E0A526]">
                Rental Terms
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-white/80">
                {product.termsSummary}
              </p>
            </div>
          )}

          {product.faqs.length > 0 && (
            <div className="border-t border-white/15 pt-4 space-y-3">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#E0A526]">
                Product FAQs
              </h2>
              {product.faqs.map((f) => (
                <div key={f.q} className="text-xs">
                  <p className="font-bold text-white">{f.q}</p>
                  <p className="mt-1 text-white/75">{f.a}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

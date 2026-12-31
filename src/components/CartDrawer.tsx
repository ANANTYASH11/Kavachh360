"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, MapPin, Minus, Plus, ShoppingCart, Tag, Trash2, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatInr } from "@/lib/pricing";

export function CartDrawer() {
  const {
    items,
    startDate,
    endDate,
    location,
    couponCode,
    couponDiscount,
    isOpen,
    lastAddedMessage,
    dismissToast,
    openCart,
    closeCart,
    updateQuantity,
    removeItem,
    setDates,
    setLocation,
    setCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState(couponCode);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [availability, setAvailability] = useState<
    Record<string, { availableCount: number; sufficient: boolean }>
  >({});

  const monthlySubtotal = items.reduce((sum, i) => {
    const discPct = i.durationDiscountPct ?? 0;
    const unitRate = Math.round(i.baseMonthlyRate * (1 - discPct / 100));
    return sum + unitRate * i.quantity;
  }, 0);
  const setupTotal = items.reduce((sum, i) => sum + i.setupFee * i.quantity, 0);
  const effectiveDiscount = Math.min(couponDiscount, monthlySubtotal);
  const netMonthly = Math.max(0, monthlySubtotal - effectiveDiscount);
  const gstAmount = Math.round((netMonthly + setupTotal) * 0.18);
  const depositEstimate = items.reduce((sum, i) => {
    const unitDep =
      typeof i.depositAmount === "number"
        ? i.depositAmount
        : Math.round(i.baseMonthlyRate * 1.5);
    return sum + unitDep * i.quantity;
  }, 0);
  const totalPayableNow = netMonthly + setupTotal + gstAmount + depositEstimate;

  useEffect(() => {
    if (!isOpen || items.length === 0) return;
    fetch("/api/availability/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        startDate,
        endDate,
        items: items.map((i) => ({ slug: i.slug, quantity: i.quantity })),
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.availability) setAvailability(data.availability);
      })
      .catch(() => {});
  }, [isOpen, items, startDate, endDate]);

  async function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    setCouponMsg(null);
    if (!couponInput.trim()) {
      setCoupon("", 0);
      return;
    }
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput.trim(), monthlySubtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCoupon("", 0);
        setCouponMsg(data.error || "Invalid coupon.");
        return;
      }
      setCoupon(data.code, data.discountAmount);
      setCouponMsg(`Applied ${data.code}: -${formatInr(data.discountAmount)}`);
    } catch {
      setCouponMsg("Could not validate coupon.");
    }
  }

  if (!isOpen) {
    if (!lastAddedMessage) return null;
    return (
      <div className="fixed top-20 right-4 z-50 flex items-center gap-3 border border-[#E0A526] bg-[#0b1626] px-4 py-3 text-xs text-white shadow-2xl">
        <ShoppingCart className="h-4 w-4 shrink-0 text-[#E0A526]" />
        <span className="font-medium">{lastAddedMessage}</span>
        <button
          type="button"
          onClick={() => {
            dismissToast();
            openCart();
          }}
          className="bg-[#E0A526] px-2.5 py-1 font-bold text-[#050a12] cursor-pointer"
        >
          View Cart
        </button>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="text-white/60 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60"
      onClick={closeCart}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-white/15 bg-[#050a12] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/15 bg-[#0b1626] px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-[#E0A526]" />
            <h2 className="font-bold text-base">Rental Cart ({items.length})</h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="p-1 text-white/75 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Dates & Location */}
          <div className="space-y-3 border border-white/15 bg-[#0b1626] p-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-1 font-mono text-[11px] uppercase text-white/65">
                  <Calendar className="h-3.5 w-3.5 text-[#E0A526]" />
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setDates(e.target.value, endDate)}
                  className="mt-1 w-full border border-white/20 bg-[#050a12] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="flex items-center gap-1 font-mono text-[11px] uppercase text-white/65">
                  <Calendar className="h-3.5 w-3.5 text-[#E0A526]" />
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setDates(startDate, e.target.value)}
                  className="mt-1 w-full border border-white/20 bg-[#050a12] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>
            <div>
              <label className="flex items-center gap-1 font-mono text-[11px] uppercase text-white/65">
                <MapPin className="h-3.5 w-3.5 text-[#E0A526]" />
                Site Location / City
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Whitefield, Bengaluru"
                className="mt-1 w-full border border-white/20 bg-[#050a12] px-2.5 py-1.5 text-xs text-white placeholder:text-white/40"
              />
            </div>
          </div>

          {items.length === 0 ? (
            <div className="border border-white/15 bg-[#0b1626] p-6 text-center text-sm text-white/70">
              Your rental cart is empty. Add cameras, solar poles, or WiFi units from the Equipment catalog.
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {items.map((item) => {
                  const avail = availability[item.slug];
                  return (
                    <div
                      key={item.slug}
                      className="border border-white/15 bg-[#0b1626] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-white">{item.name}</p>
                          <p className="font-mono text-xs text-[#E0A526]">
                            {formatInr(item.baseMonthlyRate)} / {item.unitLabel}
                          </p>
                          {avail && (
                            <p
                              className={`mt-1 font-mono text-[11px] ${
                                avail.sufficient ? "text-emerald-300" : "text-red-300"
                              }`}
                            >
                              {avail.sufficient
                                ? `${avail.availableCount} available for selected dates`
                                : `Only ${avail.availableCount} available`}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.slug)}
                          aria-label={`Remove ${item.name}`}
                          className="text-white/50 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center border border-white/20 bg-[#050a12]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.slug, item.quantity - 1)}
                            className="p-1.5 text-white/80 hover:text-[#E0A526] cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="px-3 font-mono text-xs font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.slug, item.quantity + 1)}
                            className="p-1.5 text-white/80 hover:text-[#E0A526] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="font-mono text-sm font-bold text-white">
                          {formatInr(item.baseMonthlyRate * item.quantity)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Coupon */}
              <form onSubmit={applyCoupon} className="space-y-2">
                <label className="flex items-center gap-1 font-mono text-[11px] uppercase text-white/65">
                  <Tag className="h-3.5 w-3.5 text-[#E0A526]" />
                  Promo / Coupon Code (try SITE10)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="SITE10"
                    className="flex-1 border border-white/20 bg-[#0b1626] px-3 py-2 font-mono text-xs text-white uppercase"
                  />
                  <button
                    type="submit"
                    className="border border-[#E0A526] bg-[#E0A526] px-4 py-2 text-xs font-bold text-[#050a12] cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponMsg && (
                  <p className="text-xs text-[#E0A526]">{couponMsg}</p>
                )}
              </form>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-white/15 bg-[#0b1626] p-5 space-y-2 text-xs">
            <div className="flex justify-between text-white/75">
              <span>Monthly Rental</span>
              <span className="font-mono">{formatInr(monthlySubtotal)}</span>
            </div>
            {effectiveDiscount > 0 && (
              <div className="flex justify-between text-emerald-300">
                <span>Coupon ({couponCode})</span>
                <span className="font-mono">-{formatInr(effectiveDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-white/75">
              <span>Installation / Setup Charge</span>
              <span className="font-mono">{formatInr(setupTotal)}</span>
            </div>
            <div className="flex justify-between text-white/75">
              <span>GST (18%)</span>
              <span className="font-mono">{formatInr(gstAmount)}</span>
            </div>
            <div className="flex justify-between text-white/75">
              <span>Refundable Security Deposit</span>
              <span className="font-mono">{formatInr(depositEstimate)}</span>
            </div>
            <div className="flex justify-between border-t border-white/15 pt-2 text-sm font-bold text-white">
              <span>Estimated Checkout Total</span>
              <span className="font-mono text-[#E0A526]">{formatInr(totalPayableNow)}</span>
            </div>

            <Link
              href="/checkout"
              onClick={closeCart}
              className="mt-3 block w-full bg-[#E0A526] py-3 text-center text-sm font-bold text-[#050a12] hover:brightness-95"
            >
              Proceed to Checkout
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

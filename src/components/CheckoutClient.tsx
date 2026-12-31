"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, CreditCard, FileCheck2, Lock, ShieldCheck } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatInr } from "@/lib/pricing";
import { Card } from "@/components/ui/Card";
import { Input, Label } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export function CheckoutClient() {
  const router = useRouter();
  const {
    items,
    startDate,
    endDate,
    location,
    couponCode,
    couponDiscount,
    clearCart,
  } = useCart();

  const [user, setUser] = useState<{ id: string; name: string; email: string } | null>(
    null
  );
  const [authChecked, setAuthChecked] = useState(false);

  const [siteName, setSiteName] = useState("");
  const [siteType, setSiteType] = useState("Construction Site");
  const [siteAddress, setSiteAddress] = useState("");
  const [city, setCity] = useState(location);
  const [idProofType, setIdProofType] = useState<"AADHAAR" | "PAN" | "GST_CERT" | "COMPANY_ID">("GST_CERT");
  const [idProofNumber, setIdProofNumber] = useState("");
  const [installationSlot, setInstallationSlot] = useState("Morning (9 AM - 1 PM)");
  const [agreementAccepted, setAgreementAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<{
    bookingNumber: string;
    invoiceId: string;
    invoiceNumber: string;
    totalAmount: number;
  } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setUser(d.user);
      })
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (location && !city) setCity(location);
  }, [location, city]);

  const monthlySubtotal = items.reduce(
    (sum, i) => sum + i.baseMonthlyRate * i.quantity,
    0
  );
  const setupTotal = items.reduce((sum, i) => sum + i.setupFee * i.quantity, 0);
  const effectiveDiscount = Math.min(couponDiscount, monthlySubtotal);
  const netMonthly = Math.max(0, monthlySubtotal - effectiveDiscount);
  const gstAmount = Math.round((netMonthly + setupTotal) * 0.18);
  const depositAmount = Math.round(monthlySubtotal * 1.5);
  const totalAmount = netMonthly + setupTotal + gstAmount + depositAmount;

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate,
          endDate,
          siteName,
          siteType,
          siteAddress,
          city,
          idProofType,
          idProofNumber,
          agreementAccepted,
          couponCode: couponCode || undefined,
          installationSlot,
          items: items.map((i) => ({ slug: i.slug, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Checkout failed.");
        setSubmitting(false);
        return;
      }

      setCreatedOrder(data);
      clearCart();
      setSubmitting(false);
    } catch {
      setError("Network error during checkout.");
      setSubmitting(false);
    }
  }

  if (createdOrder) {
    return (
      <Card className="p-8 space-y-5">
        <div className="flex items-center gap-3 text-emerald-300">
          <CheckCircle2 className="h-7 w-7" />
          <div>
            <p className="font-mono text-xs uppercase">Booking Created</p>
            <h2 className="text-2xl font-bold text-white">
              Order {createdOrder.bookingNumber}
            </h2>
          </div>
        </div>
        <p className="text-sm text-white/80">
          Invoice <span className="font-mono text-[#E0A526]">{createdOrder.invoiceNumber}</span>{" "}
          for <span className="font-mono font-bold text-white">{formatInr(createdOrder.totalAmount)}</span>{" "}
          has been issued. Complete payment in your Customer Portal to confirm dispatch.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            onClick={() => router.push("/portal/invoices")}
            className="px-6 py-3"
          >
            <CreditCard className="h-4 w-4" />
            Pay Now in Portal (Razorpay)
          </Button>
          <Link
            href="/portal/bookings"
            className="inline-flex items-center border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:border-[#E0A526]"
          >
            Track Order
          </Link>
        </div>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="p-8 text-center space-y-4">
        <p className="text-base text-white/80">Your rental cart is empty.</p>
        <Link
          href="/services"
          className="inline-block bg-[#E0A526] px-6 py-3 text-sm font-bold text-[#050a12]"
        >
          Browse Equipment
        </Link>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-6">
        {authChecked && !user && (
          <Card className="border-[#E0A526] p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-white">
                  Sign in required to complete booking
                </p>
                <p className="text-xs text-white/70">
                  Sign in with Email or Phone OTP; your cart items are saved.
                </p>
              </div>
              <Link
                href="/login"
                className="bg-[#E0A526] px-4 py-2 text-xs font-bold text-[#050a12]"
              >
                Sign in / OTP
              </Link>
            </div>
          </Card>
        )}

        <Card className="p-6 sm:p-8">
          <form onSubmit={handleCheckout} className="space-y-6">
            {error && (
              <div className="border border-red-400/50 bg-red-950/60 px-3 py-2 text-sm text-red-200">
                {error}
              </div>
            )}

            <div>
              <h2 className="text-base font-bold text-white">1. Installation Site Address</h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="site-name">Site / Project Name *</Label>
                  <Input
                    id="site-name"
                    required
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    placeholder="e.g. Phase 2 Tower Block"
                  />
                </div>
                <div>
                  <Label htmlFor="site-type">Site Type *</Label>
                  <select
                    id="site-type"
                    value={siteType}
                    onChange={(e) => setSiteType(e.target.value)}
                    className="mt-1 w-full border border-white/20 bg-[#050a12] px-3 py-2.5 text-sm text-white"
                  >
                    <option>Construction Site</option>
                    <option>Warehouse / Yard</option>
                    <option>Event Venue</option>
                    <option>Infrastructure / Roadwork</option>
                  </select>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Label htmlFor="site-addr">Full Site Address *</Label>
                  <Input
                    id="site-addr"
                    required
                    value={siteAddress}
                    onChange={(e) => setSiteAddress(e.target.value)}
                    placeholder="Plot / Gate / Landmark"
                  />
                </div>
                <div>
                  <Label htmlFor="site-city">City / Area *</Label>
                  <Input
                    id="site-city"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                  />
                </div>
              </div>
              <div className="mt-4">
                <Label htmlFor="install-slot">Preferred Installation Slot</Label>
                <select
                  id="install-slot"
                  value={installationSlot}
                  onChange={(e) => setInstallationSlot(e.target.value)}
                  className="mt-1 w-full border border-white/20 bg-[#050a12] px-3 py-2.5 text-sm text-white"
                >
                  <option>Morning (9 AM - 1 PM)</option>
                  <option>Afternoon (1 PM - 5 PM)</option>
                  <option>Evening (5 PM - 8 PM)</option>
                </select>
              </div>
            </div>

            <div className="border-t border-white/15 pt-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#E0A526]" />
                <h2 className="text-base font-bold text-white">2. Renter ID Verification (KYC)</h2>
              </div>
              <p className="mt-1 text-xs text-white/65">
                Required before dispatching high-value surveillance equipment to temporary sites.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="id-type">ID / Business Document *</Label>
                  <select
                    id="id-type"
                    value={idProofType}
                    onChange={(e) =>
                      setIdProofType(
                        e.target.value as "AADHAAR" | "PAN" | "GST_CERT" | "COMPANY_ID"
                      )
                    }
                    className="mt-1 w-full border border-white/20 bg-[#050a12] px-3 py-2.5 text-sm text-white"
                  >
                    <option value="GST_CERT">Company GSTIN</option>
                    <option value="PAN">PAN Card</option>
                    <option value="AADHAAR">Aadhaar (Last 4 or VID)</option>
                    <option value="COMPANY_ID">Authorized Site Work Order / ID</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="id-num">Document Number *</Label>
                  <Input
                    id="id-num"
                    required
                    value={idProofNumber}
                    onChange={(e) => setIdProofNumber(e.target.value.toUpperCase())}
                    placeholder="Enter ID / GSTIN number"
                    className="font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-white/15 pt-5">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[#E0A526]" />
                <h2 className="text-base font-bold text-white">3. Rental Agreement Acceptance</h2>
              </div>
              <label className="mt-3 flex items-start gap-2.5 text-xs text-white/80 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={agreementAccepted}
                  onChange={(e) => setAgreementAccepted(e.target.checked)}
                  className="mt-0.5 accent-[#E0A526]"
                />
                <span>
                  I accept the{" "}
                  <Link href="/terms" target="_blank" className="text-[#E0A526] underline">
                    Rental Terms &amp; Theft/Damage Policy
                  </Link>
                  ,{" "}
                  <Link href="/refund-policy" target="_blank" className="text-[#E0A526] underline">
                    Cancellation &amp; Refund Policy
                  </Link>
                  , and{" "}
                  <Link href="/privacy" target="_blank" className="text-[#E0A526] underline">
                    DPDP Privacy Notice
                  </Link>
                  .
                </span>
              </label>
            </div>

            <Button
              type="submit"
              disabled={submitting || !user}
              className="w-full py-3 text-sm"
            >
              <Lock className="h-4 w-4" />
              {submitting ? "Creating Booking..." : "Confirm Booking & Issue Invoice"}
            </Button>
          </form>
        </Card>
      </div>

      {/* Order Summary */}
      <div className="lg:col-span-5">
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-bold text-white border-b border-white/15 pb-3">
            Rental Summary ({startDate} to {endDate})
          </h2>

          <div className="space-y-2.5 text-sm">
            {items.map((item) => (
              <div key={item.slug} className="flex justify-between gap-2">
                <span className="text-white/85">
                  {item.quantity}× {item.name}
                </span>
                <span className="font-mono text-white">
                  {formatInr(item.baseMonthlyRate * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-white/15 pt-3 text-xs">
            <div className="flex justify-between text-white/75">
              <span>Monthly Rental Subtotal</span>
              <span className="font-mono">{formatInr(monthlySubtotal)}</span>
            </div>
            {effectiveDiscount > 0 && (
              <div className="flex justify-between text-emerald-300">
                <span>Coupon ({couponCode})</span>
                <span className="font-mono">-{formatInr(effectiveDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-white/75">
              <span>One-Time Setup Fee</span>
              <span className="font-mono">{formatInr(setupTotal)}</span>
            </div>
            <div className="flex justify-between text-white/75">
              <span>GST (18% on Rental + Setup)</span>
              <span className="font-mono">{formatInr(gstAmount)}</span>
            </div>
            <div className="flex justify-between text-white/75">
              <span>Refundable Security Deposit</span>
              <span className="font-mono">{formatInr(depositAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-white/15 pt-3 text-base font-bold text-white">
              <span>Total Payable</span>
              <span className="font-mono text-[#E0A526]">{formatInr(totalAmount)}</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

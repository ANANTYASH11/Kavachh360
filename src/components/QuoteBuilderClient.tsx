"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, MessageSquare, Phone } from "lucide-react";
import {
  calculateQuoteEstimate,
  formatInr,
  type ServiceRateMap,
  type SiteType,
} from "@/lib/pricing";
import { siteConfig } from "@/lib/site-config";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Label, Select } from "@/components/ui/Input";

const SITE_TYPES: SiteType[] = [
  "Construction Site",
  "Material Yard",
  "Warehouse / Godown",
  "Event Venue",
  "Infrastructure / Roadwork",
];

export function QuoteBuilderClient({
  initialSetupParam,
  serviceRates,
}: {
  initialSetupParam?: string;
  serviceRates?: ServiceRateMap;
}) {
  const [siteType, setSiteType] = useState<SiteType>("Construction Site");
  const [areaSqFt, setAreaSqFt] = useState(25000);
  const [durationMonths, setDurationMonths] = useState(6);
  const [entryPoints, setEntryPoints] = useState(2);
  const [hasPower, setHasPower] = useState(false);
  const [hasInternet, setHasInternet] = useState(false);
  const [includeMonitoring, setIncludeMonitoring] = useState(false);
  const [includeAccessControl, setIncludeAccessControl] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [city, setCity] = useState(siteConfig.city);
  const [dpdpConsent, setDpdpConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedLeadId, setSubmittedLeadId] = useState<string | null>(null);

  let plannerDeviceCount = 0;
  if (initialSetupParam) {
    try {
      const parsed = JSON.parse(initialSetupParam);
      if (Array.isArray(parsed)) plannerDeviceCount = parsed.length;
    } catch {
      plannerDeviceCount = 0;
    }
  }

  const estimate = useMemo(
    () =>
      calculateQuoteEstimate(
        {
          siteType,
          areaSqFt,
          durationMonths,
          entryPoints,
          hasPower,
          hasInternet,
          includeMonitoring,
          includeAccessControl,
        },
        serviceRates
      ),
    [
      siteType,
      areaSqFt,
      durationMonths,
      entryPoints,
      hasPower,
      hasInternet,
      includeMonitoring,
      includeAccessControl,
      serviceRates,
    ]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          companyName,
          siteType,
          city,
          areaSqFt,
          durationMonths,
          entryPoints,
          hasPower,
          hasInternet,
          includeMonitoring,
          includeAccessControl,
          source: initialSetupParam ? "3D_PLANNER" : "QUOTE_BUILDER",
          dpdpConsent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save quote request.");
        setSubmitting(false);
        return;
      }
      setSubmittedLeadId(data.leadId);
      setSubmitting(false);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  const whatsappSummary = `https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent(
    `Hi ${siteConfig.companyName}, I just built a quote (${siteType}, ${areaSqFt} sq ft, ${durationMonths} months, est. ${formatInr(
      estimate.monthlyWithGst
    )}/mo incl. GST). Reference: ${submittedLeadId ?? "New"}`
  )}`;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Site Parameters & Contact Form */}
      <Card className="lg:col-span-7 p-6 sm:p-8">
        {plannerDeviceCount > 0 && (
          <div className="mb-5 border border-[#E0A526] bg-[#050a12] px-4 py-3 text-xs text-white">
            <strong className="text-[#E0A526]">3D Site Planner Setup Loaded:</strong>{" "}
            {plannerDeviceCount} placed unit(s) imported from your 3D layout. Complete your
            site parameters below to save the quote.
          </div>
        )}
        <h2 className="text-xl font-bold text-white">1. Site Parameters</h2>
        <p className="mt-1 text-sm text-white/75">
          Adjust your site layout and utilities to see recommended equipment and monthly pricing.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="siteType">Site Type</Label>
            <Select
              id="siteType"
              value={siteType}
              onChange={(e) => setSiteType(e.target.value as SiteType)}
            >
              {SITE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label htmlFor="city">City / Locality</Label>
            <Input
              id="city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="areaSqFt">
              Site Area (sq. ft):{" "}
              <span className="font-mono text-[#E0A526]">
                {areaSqFt.toLocaleString("en-IN")}
              </span>
            </Label>
            <input
              id="areaSqFt"
              type="range"
              min={1000}
              max={150000}
              step={1000}
              value={areaSqFt}
              onChange={(e) => setAreaSqFt(Number(e.target.value))}
              className="mt-2 w-full accent-[#E0A526]"
            />
          </div>

          <div>
            <Label htmlFor="durationMonths">
              Rental Duration:{" "}
              <span className="font-mono text-[#E0A526]">{durationMonths} months</span>
              {estimate.durationDiscountPct > 0 && (
                <span className="ml-2 font-mono text-xs text-[#E0A526]">
                  (-{estimate.durationDiscountPct}%)
                </span>
              )}
            </Label>
            <input
              id="durationMonths"
              type="range"
              min={1}
              max={24}
              step={1}
              value={durationMonths}
              onChange={(e) => setDurationMonths(Number(e.target.value))}
              className="mt-2 w-full accent-[#E0A526]"
            />
          </div>

          <div>
            <Label htmlFor="entryPoints">Number of Entry / Gate Points</Label>
            <Input
              id="entryPoints"
              type="number"
              min={1}
              max={20}
              value={entryPoints}
              onChange={(e) => setEntryPoints(Math.max(1, Number(e.target.value)))}
              className="font-mono"
            />
          </div>

          <div className="space-y-2.5 pt-1">
            <span className="block text-xs font-semibold uppercase tracking-wide text-white/80">
              Site Utilities
            </span>
            <label className="flex items-center gap-2 text-sm text-white/90">
              <input
                type="checkbox"
                checked={hasPower}
                onChange={(e) => setHasPower(e.target.checked)}
                className="h-4 w-4 accent-[#E0A526]"
              />
              Grid / DG Power available on perimeter
            </label>
            <label className="flex items-center gap-2 text-sm text-white/90">
              <input
                type="checkbox"
                checked={hasInternet}
                onChange={(e) => setHasInternet(e.target.checked)}
                className="h-4 w-4 accent-[#E0A526]"
              />
              Wired broadband / fibre already available
            </label>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-white/15 pt-5 sm:grid-cols-2">
          <label className="flex items-center gap-2 border border-white/15 bg-[#050a12] p-3 text-sm text-white">
            <input
              type="checkbox"
              checked={includeMonitoring}
              onChange={(e) => setIncludeMonitoring(e.target.checked)}
              className="h-4 w-4 accent-[#E0A526]"
            />
            Add Night-Watch Remote Monitoring
          </label>
          <label className="flex items-center gap-2 border border-white/15 bg-[#050a12] p-3 text-sm text-white">
            <input
              type="checkbox"
              checked={includeAccessControl}
              onChange={(e) => setIncludeAccessControl(e.target.checked)}
              className="h-4 w-4 accent-[#E0A526]"
            />
            Add Gate Biometric Access Control
          </label>
        </div>

        {/* Step 2: Save Lead */}
        <div className="mt-8 border-t border-white/15 pt-6">
          <h2 className="text-xl font-bold text-white">2. Save &amp; Request Site Survey</h2>
          {submittedLeadId ? (
            <div className="mt-4 border border-emerald-400/40 bg-emerald-950/60 p-5">
              <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                <CheckCircle2 className="h-5 w-5" />
                Quote Request Saved (Ref: <span className="font-mono">{submittedLeadId}</span>)
              </div>
              <p className="mt-2 text-sm text-white/80">
                Our operations team will contact you to confirm a free site survey and final
                equipment placement.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {siteConfig.whatsapp && (
                  <a
                    href={whatsappSummary}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-[#E0A526] px-4 py-2 text-xs font-bold text-[#050a12]"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Send on WhatsApp
                  </a>
                )}
                {siteConfig.phone && (
                  <a
                    href={`tel:${siteConfig.phone.replace(/\s+/g, "")}`}
                    className="inline-flex items-center gap-2 border border-white/30 bg-[#050a12] px-4 py-2 text-xs font-semibold text-white"
                  >
                    <Phone className="h-4 w-4 text-[#E0A526]" />
                    Call {siteConfig.phone}
                  </a>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {error && (
                <div className="border border-red-400/50 bg-red-950/60 px-3 py-2 text-sm text-red-200">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label>Your Name *</Label>
                  <Input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Phone / WhatsApp *</Label>
                  <Input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98..."
                  />
                </div>
                <div>
                  <Label>Work Email (optional)</Label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Company / Site Name</Label>
                  <Input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 border border-white/15 bg-[#050a12] p-3 text-xs text-white/75">
                <input
                  type="checkbox"
                  required
                  checked={dpdpConsent}
                  onChange={(e) => setDpdpConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#E0A526]"
                />
                <span>
                  I consent to {siteConfig.companyName} storing and using my contact and site
                  details to prepare a rental quote and arrange a site survey under India&apos;s
                  DPDP Act, 2023.
                </span>
              </label>

              <Button type="submit" disabled={submitting} className="w-full py-3">
                {submitting ? "Saving Quote Request..." : "Save Quote & Request Callback"}
              </Button>
            </form>
          )}
        </div>
      </Card>

      {/* Right: Live Estimate Breakdown */}
      <aside className="lg:col-span-5">
        <div className="sticky top-24 border border-[#E0A526]/40 bg-[#0b1626] p-6 text-white">
          <div className="flex items-center justify-between border-b border-white/15 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Estimated Monthly Setup
            </span>
            <span className="font-mono text-xs text-white/60">18% GST</span>
          </div>

          <ul className="mt-4 divide-y divide-white/15">
            {estimate.lines.map((line) => (
              <li key={line.slug} className="flex items-start justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-medium text-white">
                    {line.quantity}x {line.label}
                  </p>
                  <p className="font-mono text-xs text-white/60">
                    {formatInr(line.unitMonthlyRate)}/mo · Setup {formatInr(line.unitSetupFee)}
                  </p>
                </div>
                <span className="font-mono font-semibold text-white">
                  {formatInr(line.monthlyTotal)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2 border-t border-white/15 pt-4 text-sm">
            <div className="flex justify-between text-white/80">
              <span>Monthly Subtotal</span>
              <span className="font-mono">{formatInr(estimate.subtotalMonthly)}</span>
            </div>
            {estimate.durationDiscountPct > 0 && (
              <div className="flex justify-between text-[#E0A526]">
                <span>Duration Discount ({estimate.durationDiscountPct}%)</span>
                <span className="font-mono">
                  -{formatInr(estimate.subtotalMonthly - estimate.discountedMonthly)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-white/80">
              <span>GST (18%)</span>
              <span className="font-mono">{formatInr(estimate.gstAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-white/15 pt-3 text-lg font-bold text-white">
              <span>Estimated Monthly (incl. GST)</span>
              <span className="font-mono text-[#E0A526]">
                {formatInr(estimate.monthlyWithGst)}
              </span>
            </div>
          </div>

          <div className="mt-5 border border-white/15 bg-[#050a12] p-3.5 font-mono text-xs text-white/80 space-y-1">
            <div className="flex justify-between">
              <span>One-time Setup Fee (excl. GST):</span>
              <span>{formatInr(estimate.setupFeeTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Est. Refundable Deposit:</span>
              <span>{formatInr(estimate.depositEstimate)}</span>
            </div>
          </div>

          <p className="mt-4 text-xs text-white/60">
            Estimate only. Final camera count, pole height, and SIM signal are confirmed during
            our on-site survey.
          </p>
        </div>
      </aside>
    </div>
  );
}

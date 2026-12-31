"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { siteConfig } from "@/lib/site-config";
import { formatInr } from "@/lib/pricing";

export interface PlannerServiceOption {
  id: string;
  slug: string;
  name: string;
  baseMonthlyRate: number;
  cameraFovDeg: number | null;
}

interface PlacedMarker {
  id: string;
  x: number;
  y: number;
  angleDeg: number;
  serviceSlug: string;
  serviceName: string;
  monthlyRate: number;
}

export function SitePlanEstimator({
  services,
  children,
}: {
  services: PlannerServiceOption[];
  children?: React.ReactNode;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string>(
    services[0]?.slug ?? "4mp-ip-bullet-cctv"
  );
  const [markers, setMarkers] = useState<PlacedMarker[]>([]);

  // Quote form state in #quote footer
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leadId, setLeadId] = useState<string | null>(null);

  const selectedService =
    services.find((s) => s.slug === selectedSlug) ?? services[0];

  const monthlySubtotal = markers.reduce((sum, m) => sum + m.monthlyRate, 0);
  const gstAmount = Math.round(monthlySubtotal * siteConfig.gstRate);

  function handleMapClick(e: React.MouseEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg || !selectedService) return;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;

    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const angleDeg = (Math.atan2(240 - pt.y, 400 - pt.x) * 180) / Math.PI;

    setMarkers((prev) => [
      ...prev,
      {
        id: `cam-${Date.now()}-${prev.length}`,
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        angleDeg,
        serviceSlug: selectedService.slug,
        serviceName: selectedService.name,
        monthlyRate: selectedService.baseMonthlyRate,
      },
    ]);
  }

  async function handleQuoteSubmit(e: React.FormEvent) {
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
          city: city || siteConfig.city,
          siteType: "Construction Site",
          areaSqFt: 20000,
          durationMonths: 3,
          entryPoints: Math.max(1, markers.length),
          hasPower: !markers.some((m) => m.serviceSlug.includes("solar")),
          hasInternet: false,
          selectedSetupJson: markers,
          source: "QUOTE_BUILDER",
          dpdpConsent: consent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save your request.");
        setSubmitting(false);
        return;
      }
      setLeadId(data.leadId);
      setSubmitting(false);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  const setupParam = encodeURIComponent(
    JSON.stringify(
      markers.map((m) => ({
        slug: m.serviceSlug,
        label: m.serviceName,
        x: m.x,
        y: m.y,
      }))
    )
  );

  return (
    <>
      <section id="plan" className="pt-16 sm:pt-20">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <h2 className="font-display text-4xl sm:text-6xl font-bold text-white">
              Tap your site to place cameras
            </h2>
            <div className="flex flex-wrap gap-2">
              {services.map((s) => {
                const active = s.slug === selectedSlug;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSlug(s.slug)}
                    className={`px-3 py-1.5 text-sm font-semibold border-2 transition-colors ${
                      active
                        ? "border-[#E0A526] bg-[#E0A526] text-[#050a12]"
                        : "border-[#1f3656] bg-[#0b1626] text-white hover:border-[#E0A526]"
                    }`}
                  >
                    {s.name} ({formatInr(s.baseMonthlyRate)})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] border-2 border-[#1f3656] bg-[#0b1626]">
            <svg
              ref={svgRef}
              id="map"
              viewBox="0 0 800 480"
              role="img"
              aria-label="Interactive construction site plan — tap to place cameras"
              onClick={handleMapClick}
              className="w-full bg-[#0f2a47] cursor-crosshair block select-none"
            >
              <rect
                x="30"
                y="30"
                width="740"
                height="420"
                fill="none"
                stroke="#E0A526"
                strokeWidth="4"
                strokeDasharray="24 8"
              />
              <g fill="#1b3a5f">
                <rect x="300" y="150" width="240" height="170" />
                <rect x="60" y="60" width="130" height="80" />
                <rect x="600" y="340" width="130" height="80" />
              </g>
              <g fontSize="20" textAnchor="middle" fill="#ffffff">
                <text x="420" y="240">Building</text>
                <text x="125" y="106">Office</text>
                <text x="665" y="386">Materials</text>
                <text x="400" y="470">Gate</text>
              </g>
              <g id="cams">
                {markers.map((m) => (
                  <g
                    key={m.id}
                    transform={`translate(${m.x} ${m.y}) rotate(${m.angleDeg})`}
                  >
                    <path
                      d="M0 0L170-80Q205 0 170 80Z"
                      fill="#E0A526"
                      opacity="0.45"
                    />
                    <circle r="11" fill="#E0A526" stroke="#050a12" strokeWidth="3" />
                  </g>
                ))}
              </g>
            </svg>

            <div className="p-8 flex flex-col justify-between text-white">
              <div>
                <h3 id="count" className="font-display text-3xl font-bold text-white">
                  {markers.length === 0
                    ? "No cameras yet"
                    : `${markers.length} ${markers.length === 1 ? "unit" : "units"} placed`}
                </h3>
                <strong
                  id="price"
                  className="block font-display text-6xl font-bold text-[#E0A526] mt-1"
                >
                  {formatInr(monthlySubtotal)}
                </strong>
                <p className="mt-2 text-base text-white/80">
                  per month before GST
                  {markers.length > 0 && ` (+ ${formatInr(gstAmount)} GST = ${formatInr(monthlySubtotal + gstAmount)}/mo)`}.
                  Coverage is approximate and confirmed at a site visit.
                </p>

                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    id="clear"
                    onClick={() => setMarkers([])}
                    className="border-2 border-[#E0A526] px-4 py-2 text-sm font-semibold text-[#E0A526] hover:bg-[#E0A526]/10"
                  >
                    Clear cameras
                  </button>
                  {markers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setMarkers((prev) => prev.slice(0, -1))}
                      className="border-2 border-white/40 px-4 py-2 text-sm font-semibold text-white hover:border-[#E0A526]"
                    >
                      Undo last
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2">
                <a
                  href="#quote"
                  className="inline-block text-center bg-[#E0A526] text-[#050a12] font-semibold px-6 py-3.5 rounded-[4px] hover:brightness-95"
                >
                  Quote this setup
                </a>
                {markers.length > 0 && (
                  <Link
                    href={`/quote?setup=${setupParam}`}
                    className="text-center text-sm font-semibold text-[#E0A526] underline"
                  >
                    Open full quote calculator
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {children}

      {/* Navy Quote Form Section */}
      <section id="quote" className="mt-20 border-t border-white/15 bg-[#0b1626] py-16 text-white">
        <div className="mx-auto max-w-[1200px] px-6 grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5">
            <h2 className="font-display text-4xl sm:text-6xl font-bold text-white">
              Tell us where your site is
            </h2>
            <p className="mt-3 text-lg text-white/80">
              We&apos;ll visit, suggest camera positions and give you a written price.
            </p>
            {markers.length > 0 && (
              <p className="mt-4 font-semibold text-base text-[var(--accent)]">
                Selected setup: {markers.length} unit(s) — est. {formatInr(monthlySubtotal)}/mo
                + GST
              </p>
            )}
          </div>

          <div className="lg:col-span-7 bg-[#050a12] text-white p-6 sm:p-8 border border-white/15">
            {leadId ? (
              <div className="space-y-3">
                <h3 className="font-display text-3xl font-bold text-[#E0A526]">
                  Enquiry saved (Ref: {leadId})
                </h3>
                <p className="text-base text-white/90">
                  Our team will call you on {phone} to schedule a site visit{city || siteConfig.city ? ` at ${city || siteConfig.city}` : ""}.
                </p>
                {siteConfig.whatsapp && (
                  <a
                    href={`https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent(
                      `Hi ${siteConfig.companyName}, I submitted an enquiry (Ref: ${leadId})${city || siteConfig.city ? ` for my site in ${city || siteConfig.city}` : ""}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block bg-[#E0A526] text-[#050a12] font-semibold px-5 py-3 rounded-[4px]"
                  >
                    Message us on WhatsApp
                  </a>
                )}
              </div>
            ) : (
              <form onSubmit={handleQuoteSubmit} className="space-y-4">
                {error && (
                  <div className="border-2 border-red-400 bg-red-950/60 px-3 py-2 text-sm text-red-200">
                    {error}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="q-name" className="block text-sm font-semibold text-white">
                      Name
                    </label>
                    <input
                      id="q-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="mt-1 w-full border-2 border-[#1f3656] px-3 py-2 text-base bg-[#0b1626] text-white placeholder:text-white/40 focus:border-[#E0A526] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="q-phone" className="block text-sm font-semibold text-white">
                      Phone
                    </label>
                    <input
                      id="q-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98..."
                      className="mt-1 w-full border-2 border-[#1f3656] px-3 py-2 text-base bg-[#0b1626] text-white placeholder:text-white/40 focus:border-[#E0A526] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="q-city" className="block text-sm font-semibold text-white">
                      Site location
                    </label>
                    <input
                      id="q-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder={siteConfig.city ? `e.g. Site Area, ${siteConfig.city}` : "e.g. Sector 5, Site Location"}
                      className="mt-1 w-full border-2 border-[#1f3656] px-3 py-2 text-base bg-[#0b1626] text-white placeholder:text-white/40 focus:border-[#E0A526] focus:outline-none"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-sm text-white/80">
                  <input
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#E0A526]"
                  />
                  <span>
                    I agree to {siteConfig.companyName} contacting me regarding this rental
                    enquiry under India&apos;s DPDP Act, 2023.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#E0A526] text-[#050a12] font-semibold px-6 py-3 rounded-[4px] hover:brightness-95 disabled:opacity-60"
                >
                  {submitting ? "Saving..." : "Request site visit & quote"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

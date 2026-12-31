"use client";

import { useState } from "react";
import { siteConfig } from "@/lib/site-config";

export function LandingQuickForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [siteLocation, setSiteLocation] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          city: siteLocation,
          message: `Callback request from home page for site in ${siteLocation}`,
          dpdpConsent: consent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit your enquiry.");
        setSubmitting(false);
        return;
      }
      setDone(true);
      setSubmitting(false);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="border border-emerald-300 bg-emerald-50 p-6 text-sm text-emerald-900">
        <p className="font-semibold">Enquiry received.</p>
        <p className="mt-1">
          Our team will call you on {phone} to discuss your site at {siteLocation}.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="quick-name" className="block text-sm font-medium text-[#171A1F]">
            Name
          </label>
          <input
            id="quick-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="mt-1 block w-full border border-[#E5E7EB] bg-white px-3 py-2.5 text-sm text-[#171A1F] focus:border-[#C2480A] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="quick-phone" className="block text-sm font-medium text-[#171A1F]">
            Phone
          </label>
          <input
            id="quick-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98..."
            className="mt-1 block w-full border border-[#E5E7EB] bg-white px-3 py-2.5 text-sm text-[#171A1F] focus:border-[#C2480A] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="quick-location" className="block text-sm font-medium text-[#171A1F]">
            Site location
          </label>
          <input
            id="quick-location"
            type="text"
            required
            value={siteLocation}
            onChange={(e) => setSiteLocation(e.target.value)}
            placeholder={siteConfig.city ? `e.g. Site Area, ${siteConfig.city}` : "e.g. Site Location"}
            className="mt-1 block w-full border border-[#E5E7EB] bg-white px-3 py-2.5 text-sm text-[#171A1F] focus:border-[#C2480A] focus:outline-none"
          />
        </div>
      </div>

      <label className="flex items-start gap-2.5 text-xs text-[#5B616B]">
        <input
          type="checkbox"
          required
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#C2480A]"
        />
        <span>
          I agree to {siteConfig.companyName} using my phone number and site location to contact
          me about equipment rental (DPDP Act, 2023).
        </span>
      </label>

      <button
        type="submit"
        disabled={submitting}
        className="bg-[#C2480A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#A63C07] disabled:opacity-60"
      >
        {submitting ? "Sending..." : "Request callback"}
      </button>
    </form>
  );
}

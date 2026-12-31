"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Input";

export function ContactFormClient() {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    companyName: "",
    city: siteConfig.city,
    message: "",
    dpdpConsent: false,
  });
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
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit message.");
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
      <div className="border border-emerald-400/40 bg-emerald-950/60 p-6">
        <div className="flex items-center gap-2 font-semibold text-emerald-300">
          <CheckCircle2 className="h-5 w-5" />
          Inquiry Received
        </div>
        <p className="mt-2 text-sm text-white/80">
          Thank you. Our dispatch team will call or message you shortly.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="border border-red-400/50 bg-red-950/60 px-3 py-2 text-sm text-red-200">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label>Name *</Label>
          <Input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <div>
          <Label>Phone / WhatsApp *</Label>
          <Input
            type="tel"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <div>
          <Label>Email</Label>
          <Input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <div>
          <Label>City *</Label>
          <Input
            type="text"
            required
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
        </div>
      </div>

      <div>
        <Label>Site Details &amp; Requirement *</Label>
        <Textarea
          rows={4}
          required
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          placeholder="Tell us about your site location, approximate area, and start date..."
        />
      </div>

      <label className="flex items-start gap-2.5 border border-white/15 bg-[#050a12] p-3 text-xs text-white/75">
        <input
          type="checkbox"
          required
          checked={form.dpdpConsent}
          onChange={(e) => setForm({ ...form, dpdpConsent: e.target.checked })}
          className="mt-0.5 h-4 w-4 accent-[#E0A526]"
        />
        <span>
          I consent to {siteConfig.companyName} processing my contact details to respond to this
          inquiry under India&apos;s DPDP Act, 2023.
        </span>
      </label>

      <Button type="submit" disabled={submitting} className="w-full py-3">
        {submitting ? "Sending..." : "Send Requirement"}
      </Button>
    </form>
  );
}

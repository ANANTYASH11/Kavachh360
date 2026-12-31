"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Label } from "@/components/ui/Input";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    companyName: "",
    gstin: "",
    billingAddress: "",
    city: "Bengaluru",
    dpdpConsent: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo || "/portal");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col justify-center px-4 py-12 bg-[#050a12] text-white">
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <BrandLogo className="h-8 w-8 shrink-0" />
            <span className="text-lg font-bold tracking-tight text-white">
              Kavachh360
            </span>
          </Link>
          <Link href="/login" className="text-sm font-medium text-white/75 hover:text-[#E0A526]">
            Already registered? Sign in
          </Link>
        </div>

        <Card className="p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
            Customer Onboarding
          </p>
          <h1 className="mt-1 font-anton text-3xl text-white">
            Create a customer account
          </h1>
          <p className="mt-1 text-sm text-white/75">
            Manage quotes, active site rentals, invoices, and support tickets.
          </p>

          {error && (
            <div className="mt-4 border border-red-400/50 bg-red-950/60 px-3 py-2 text-sm text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Full Name</Label>
                <Input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div>
                <Label>Phone</Label>
                <Input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98..."
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Work Email</Label>
                <Input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div>
                <Label>Password (min 8 chars)</Label>
                <Input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Company / Firm Name</Label>
                <Input
                  type="text"
                  required
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                />
              </div>
              <div>
                <Label>GSTIN (optional)</Label>
                <Input
                  type="text"
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                  className="font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Label>Billing Address</Label>
                <Input
                  type="text"
                  required
                  value={form.billingAddress}
                  onChange={(e) => setForm({ ...form, billingAddress: e.target.value })}
                />
              </div>
              <div>
                <Label>City</Label>
                <Input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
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
                I consent to Kavachh360 processing my contact, company, and site details for
                equipment rental, billing, and support in accordance with India&apos;s Digital
                Personal Data Protection (DPDP) Act, 2023.
              </span>
            </label>

            <Button type="submit" disabled={loading} className="w-full py-2.5">
              {loading ? "Creating account..." : "Create Account"}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}

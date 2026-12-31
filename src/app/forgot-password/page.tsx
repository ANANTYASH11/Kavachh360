"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Label } from "@/components/ui/Input";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not process request.");
        setLoading(false);
        return;
      }
      setDevResetUrl(data.devResetUrl || null);
      setSubmitted(true);
      setLoading(false);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col justify-center px-4 py-12 bg-[#050a12] text-white">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <BrandLogo className="h-8 w-8 shrink-0" />
            <span className="text-lg font-bold tracking-tight text-white">
              Kavachh360
            </span>
          </Link>
          <Link href="/login" className="inline-flex items-center gap-1 text-sm font-medium text-white/75 hover:text-[#E0A526]">
            <ArrowLeft className="h-4 w-4" />
            Sign in
          </Link>
        </div>

        <Card className="p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
            Account Recovery
          </p>
          <h1 className="mt-1 font-anton text-3xl text-white">Reset password</h1>
          <p className="mt-1 text-sm text-white/75">
            Enter your account email and we will send a password reset link.
          </p>

          {submitted ? (
            <div className="mt-6 space-y-4">
              <div className="border border-emerald-500/40 bg-emerald-950/40 p-4 text-sm text-emerald-200">
                If an account exists for <span className="font-mono">{email}</span>, a reset link has been issued (valid for 30 minutes).
              </div>
              {devResetUrl && (
                <div className="border border-[#E0A526]/40 bg-[#E0A526]/10 p-3 text-xs text-[#E0A526]">
                  Dev reset link:{" "}
                  <Link href={devResetUrl} className="underline font-mono break-all">
                    {devResetUrl}
                  </Link>
                </div>
              )}
              <Link href="/login" className="inline-block text-sm font-semibold text-[#E0A526] underline">
                Return to Sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="border border-red-400/50 bg-red-950/60 px-3 py-2 text-sm text-red-200">
                  {error}
                </div>
              )}
              <div>
                <Label htmlFor="reset-email">Work Email</Label>
                <Input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.in"
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full py-2.5">
                {loading ? "Sending..." : "Send Reset Link"}
                <Mail className="h-4 w-4" />
              </Button>
            </form>
          )}
        </Card>
      </div>
    </main>
  );
}

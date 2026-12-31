"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Mail, Phone, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Label } from "@/components/ui/Input";

const DEMO_ACCOUNTS = [
  { label: "Owner", email: "owner@cctvwallah.in" },
  { label: "Staff", email: "staff@cctvwallah.in" },
  { label: "Technician", email: "tech@cctvwallah.in" },
  { label: "Customer", email: "customer@buildcorp.in" },
];

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Phone OTP state
  const [phone, setPhone] = useState("");
  const [otpName, setOtpName] = useState("");
  const [otpChallengeId, setOtpChallengeId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpMaskedTarget, setOtpMaskedTarget] = useState("");
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  // Admin 2-step state
  const [twoStepChallengeId, setTwoStepChallengeId] = useState<string | null>(null);
  const [twoStepMaskedTarget, setTwoStepMaskedTarget] = useState("");
  const [twoStepCode, setTwoStepCode] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }

      if (data.requiresTwoStep) {
        setTwoStepChallengeId(data.challengeId);
        setTwoStepMaskedTarget(data.maskedTarget || "your registered contact");
        setDevOtpHint(data.devOtpHint || null);
        setLoading(false);
        return;
      }

      setLoading(false);
      router.push(data.redirectTo || "/portal");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  async function handleTwoStepSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!twoStepChallengeId) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/admin-2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeId: twoStepChallengeId,
          code: twoStepCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed.");
        setLoading(false);
        return;
      }
      setLoading(false);
      router.push(data.redirectTo || "/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  async function handleOtpRequest(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP.");
        setLoading(false);
        return;
      }
      setOtpChallengeId(data.challengeId);
      setOtpMaskedTarget(data.maskedTarget);
      setDevOtpHint(data.devOtpHint || null);
      setLoading(false);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  async function handleOtpVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!otpChallengeId) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeId: otpChallengeId,
          code: otpCode,
          name: otpName.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "OTP verification failed.");
        setLoading(false);
        return;
      }
      setLoading(false);
      router.push(data.redirectTo || "/portal");
      router.refresh();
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
          <Link href="/" className="text-sm font-medium text-white/75 hover:text-[#E0A526]">
            Back to site
          </Link>
        </div>

        <Card className="p-6 sm:p-8">
          {twoStepChallengeId ? (
            <div>
              <div className="mb-6">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E0A526]">
                  <ShieldCheck className="h-4 w-4" />
                  Admin 2-Step Verification
                </div>
                <h1 className="mt-1 font-anton text-3xl text-white">Verify login</h1>
                <p className="mt-1 text-sm text-white/75">
                  Enter the 6-digit security code sent to {twoStepMaskedTarget}.
                </p>
              </div>

              {devOtpHint && (
                <div className="mb-4 border border-[#E0A526]/40 bg-[#E0A526]/10 px-3 py-2 font-mono text-xs text-[#E0A526]">
                  Dev verification code: <strong>{devOtpHint}</strong>
                </div>
              )}

              {error && (
                <div className="mb-4 border border-red-400/50 bg-red-950/60 px-3 py-2 text-sm text-red-200">
                  {error}
                </div>
              )}

              <form onSubmit={handleTwoStepSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="two-step-code">6-Digit Security Code</Label>
                  <Input
                    id="two-step-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={twoStepCode}
                    onChange={(e) => setTwoStepCode(e.target.value)}
                    placeholder="123456"
                    className="font-mono tracking-widest text-center text-lg"
                  />
                </div>
                <Button type="submit" disabled={loading} className="w-full py-2.5">
                  {loading ? "Verifying..." : "Complete Admin Sign In"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setTwoStepChallengeId(null);
                    setTwoStepCode("");
                    setDevOtpHint(null);
                    setError(null);
                  }}
                  className="w-full text-center text-xs text-white/65 hover:text-[#E0A526]"
                >
                  Cancel and return to sign in
                </button>
              </form>
            </div>
          ) : (
            <>
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
                  Portal &amp; Operations Access
                </p>
                <h1 className="mt-1 font-anton text-3xl text-white">Sign in</h1>
                <p className="mt-1 text-sm text-white/75">
                  Access your site equipment, invoices, or operations console.
                </p>
              </div>

              <div className="mb-5 grid grid-cols-2 border border-white/15 bg-[#050a12] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("email");
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    mode === "email"
                      ? "bg-[#E0A526] text-[#050a12]"
                      : "text-white/75 hover:text-white"
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Email &amp; Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("otp");
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    mode === "otp"
                      ? "bg-[#E0A526] text-[#050a12]"
                      : "text-white/75 hover:text-white"
                  }`}
                >
                  <Phone className="h-3.5 w-3.5" />
                  Phone OTP
                </button>
              </div>

              {error && (
                <div className="mb-4 border border-red-400/50 bg-red-950/60 px-3 py-2 text-sm text-red-200">
                  {error}
                </div>
              )}

              {mode === "email" ? (
                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="email">Work Email</Label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.in"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      <Link
                        href="/forgot-password"
                        className="text-xs font-medium text-[#E0A526] hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <Input
                      id="password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>

                  <Button type="submit" disabled={loading} className="w-full py-2.5">
                    {loading ? "Signing in..." : "Sign in"}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </form>
              ) : !otpChallengeId ? (
                <form onSubmit={handleOtpRequest} className="space-y-4">
                  <div>
                    <Label htmlFor="otp-phone">Mobile Number</Label>
                    <Input
                      id="otp-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full py-2.5">
                    {loading ? "Sending OTP..." : "Send 6-Digit OTP"}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleOtpVerify} className="space-y-4">
                  {devOtpHint && (
                    <div className="border border-[#E0A526]/40 bg-[#E0A526]/10 px-3 py-2 font-mono text-xs text-[#E0A526]">
                      Dev OTP: <strong>{devOtpHint}</strong>
                    </div>
                  )}
                  <p className="text-xs text-white/75">
                    Code sent to <span className="font-mono text-white">{otpMaskedTarget}</span>
                  </p>
                  <div>
                    <Label htmlFor="otp-code">6-Digit OTP</Label>
                    <Input
                      id="otp-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                      className="font-mono tracking-widest text-center text-lg"
                    />
                  </div>
                  <div>
                    <Label htmlFor="otp-name">Your Name (for new accounts)</Label>
                    <Input
                      id="otp-name"
                      type="text"
                      value={otpName}
                      onChange={(e) => setOtpName(e.target.value)}
                      placeholder="Site Manager Name"
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full py-2.5">
                    {loading ? "Verifying..." : "Verify & Sign in"}
                    <KeyRound className="h-4 w-4" />
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpChallengeId(null);
                      setOtpCode("");
                      setDevOtpHint(null);
                    }}
                    className="w-full text-center text-xs text-white/65 hover:text-[#E0A526]"
                  >
                    Change mobile number
                  </button>
                </form>
              )}

              <p className="mt-5 text-sm text-white/75">
                New customer?{" "}
                <Link href="/register" className="font-semibold text-[#E0A526] underline">
                  Create a site account
                </Link>
              </p>

              {mode === "email" && (
                <div className="mt-6 border-t border-white/15 pt-5">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-white/60">
                    Development Demo Accounts (password: DemoPass@123)
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {DEMO_ACCOUNTS.map((acc) => (
                      <button
                        key={acc.email}
                        type="button"
                        onClick={() => {
                          setEmail(acc.email);
                          setPassword("DemoPass@123");
                        }}
                        className="border border-white/15 bg-[#050a12] px-2.5 py-2 text-left text-xs hover:border-[#E0A526] cursor-pointer"
                      >
                        <div className="font-bold text-white">{acc.label}</div>
                        <div className="truncate font-mono text-[10px] text-white/65">
                          {acc.email}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </main>
  );
}

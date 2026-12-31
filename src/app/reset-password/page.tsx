"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, KeyRound } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Label } from "@/components/ui/Input";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not reset password.");
        setLoading(false);
        return;
      }
      setDone(true);
      setLoading(false);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="mt-6 space-y-3 text-sm text-red-200">
        <p>Missing password reset token.</p>
        <Link href="/forgot-password" className="text-[#E0A526] underline">
          Request a new reset link
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="mt-6 space-y-4">
        <div className="flex items-center gap-2 border border-emerald-500/40 bg-emerald-950/40 p-4 text-sm text-emerald-200">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          Password updated and all active sessions have been signed out.
        </div>
        <Link href="/login" className="inline-block bg-[#E0A526] px-5 py-2.5 text-sm font-bold text-[#050a12]">
          Sign in with new password
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      {error && (
        <div className="border border-red-400/50 bg-red-950/60 px-3 py-2 text-sm text-red-200">
          {error}
        </div>
      )}
      <div>
        <Label htmlFor="new-password">New Password</Label>
        <Input
          id="new-password"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 characters"
        />
      </div>
      <div>
        <Label htmlFor="confirm-password">Confirm Password</Label>
        <Input
          id="confirm-password"
          type="password"
          required
          minLength={8}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Re-enter password"
        />
      </div>
      <Button type="submit" disabled={loading} className="w-full py-2.5">
        {loading ? "Updating..." : "Update Password"}
        <KeyRound className="h-4 w-4" />
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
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
        </div>

        <Card className="p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
            Account Recovery
          </p>
          <h1 className="mt-1 font-anton text-3xl text-white">Set new password</h1>
          <Suspense fallback={<p className="mt-4 text-sm text-white/60">Loading...</p>}>
            <ResetPasswordForm />
          </Suspense>
        </Card>
      </div>
    </main>
  );
}

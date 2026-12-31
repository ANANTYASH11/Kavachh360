"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";

const CONSENT_KEY = "kavachh360_analytics_consent";

export function ConsentAnalytics() {
  const [consent, setConsent] = useState<"granted" | "denied" | null>(null);
  const [mounted, setMounted] = useState(false);
  const gaId = process.env.NEXT_PUBLIC_GA_ID?.trim();

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem(CONSENT_KEY);
      if (saved === "granted" || saved === "denied") {
        setConsent(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function saveChoice(choice: "granted" | "denied") {
    setConsent(choice);
    try {
      localStorage.setItem(CONSENT_KEY, choice);
    } catch {
      // ignore
    }
  }

  return (
    <>
      {consent === "granted" && gaId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}', { anonymize_ip: true });`}
          </Script>
        </>
      )}

      {mounted && consent === null && (
        <div className="fixed bottom-4 left-4 z-40 max-w-sm border border-white/20 bg-[#0b1626] p-4 text-xs text-white shadow-xl">
          <p className="font-semibold text-white">Privacy &amp; Analytics (DPDP)</p>
          <p className="mt-1 text-white/75">
            We use essential session cookies for login and cart. Optional analytics are only loaded with your consent.{" "}
            <Link href="/privacy" className="text-[#E0A526] underline">
              Privacy Policy
            </Link>
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => saveChoice("granted")}
              className="bg-[#E0A526] px-3 py-1.5 font-bold text-[#050a12] cursor-pointer"
            >
              Accept Analytics
            </button>
            <button
              type="button"
              onClick={() => saveChoice("denied")}
              className="border border-white/25 px-3 py-1.5 font-semibold text-white/80 hover:text-white cursor-pointer"
            >
              Essential Only
            </button>
          </div>
        </div>
      )}
    </>
  );
}

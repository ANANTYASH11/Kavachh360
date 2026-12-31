"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { KavachhBotIcon } from "@/components/KavachhBotIcon";
import { SiteAssistantWidget } from "@/components/SiteAssistantWidget";
import { useCart } from "@/context/CartContext";

const FloatingCameraWidget = dynamic(
  () => import("@/components/three/FloatingCameraWidget"),
  { ssr: false }
);

function StillCameraBadge() {
  return (
    <div className="relative flex h-[76px] w-[76px] items-center justify-center rounded-full border border-white/20 bg-[#0b1626]/90 shadow-lg">
      <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
        <rect x="14" y="16" width="28" height="15" rx="4" fill="#f1f5f9" />
        <rect x="34" y="16" width="4" height="15" fill="#E0A526" />
        <circle cx="44" cy="23.5" r="6.5" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
        <rect x="25" y="31" width="5" height="16" fill="#64748b" />
        <rect x="16" y="47" width="23" height="4" rx="2" fill="#334155" />
      </svg>
      <span className="absolute right-4 top-4 h-2 w-2 animate-pulse rounded-full bg-red-500" />
    </div>
  );
}

export function FloatingContactBar() {
  const pathname = usePathname();
  const { isOpen: cartOpen } = useCart();
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [readyFor3D, setReadyFor3D] = useState(false);
  const [use3D, setUse3D] = useState(false);

  // Hide floating 3D camera where it could cover dense interactive workflows
  const hideCameraHere =
    assistantOpen ||
    cartOpen ||
    pathname?.startsWith("/checkout") ||
    pathname?.startsWith("/site-planner") ||
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/portal") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setReadyFor3D(true);
      try {
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const weakCpu =
          typeof navigator.hardwareConcurrency === "number" &&
          navigator.hardwareConcurrency <= 4;
        const isSmallMobile = window.innerWidth < 640;
        const canvas = document.createElement("canvas");
        const hasWebgl = Boolean(
          canvas.getContext("webgl2") || canvas.getContext("webgl")
        );
        if (!reducedMotion && !weakCpu && !isSmallMobile && hasWebgl) {
          setUse3D(true);
        }
      } catch {
        setUse3D(false);
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      {assistantOpen && (
        <SiteAssistantWidget
          externalOpen={assistantOpen}
          onClose={() => setAssistantOpen(false)}
        />
      )}

      <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-1.5">
        {!hideCameraHere && readyFor3D && (
          <button
            type="button"
            onClick={() => setAssistantOpen(true)}
            aria-label="Tap 3D camera to open Ask Kavachh360 chat"
            className="h-[84px] w-[84px] flex items-center justify-center rounded-full cursor-pointer transition-transform hover:scale-105"
          >
            {use3D ? <FloatingCameraWidget /> : <StillCameraBadge />}
          </button>
        )}

        <button
          id="ask-kavachh-btn"
          type="button"
          onClick={() => setAssistantOpen((prev) => !prev)}
          aria-label="Ask Kavachh360"
          className="inline-flex items-center gap-2 rounded-full border-2 border-[#050a12] bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-[#050a12] shadow-lg hover:brightness-95 cursor-pointer"
        >
          <KavachhBotIcon className="h-5 w-5 shrink-0" />
          <span>Ask Kavachh360</span>
        </button>
      </div>
    </>
  );
}

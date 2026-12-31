"use client";

import dynamic from "next/dynamic";
import React, { useEffect, useState } from "react";
import { Camera, RotateCw } from "lucide-react";
import { HERO_HOTSPOTS } from "./HeroCameraCanvas";

const HeroCameraCanvas = dynamic(() => import("./HeroCameraCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#25282C] text-[#9C9890]">
      <RotateCw className="h-6 w-6 animate-spin text-[#E85D04]" />
      <span className="mt-2 font-mono text-xs">Loading 3D Camera Rig...</span>
    </div>
  ),
});

class SceneErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function HeroCameraShowcase() {
  const [activeHotspotId, setActiveHotspotId] = useState<string>("lens");
  const [canRender3D, setCanRender3D] = useState<boolean>(false);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setCanRender3D(false);
      setFallbackReason("Reduced motion enabled — showing static equipment preview.");
      return;
    }

    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      if (!gl) {
        setCanRender3D(false);
        setFallbackReason("WebGL unavailable — showing static equipment preview.");
        return;
      }
      setCanRender3D(true);
    } catch {
      setCanRender3D(false);
      setFallbackReason("WebGL unavailable — showing static equipment preview.");
    }
  }, []);

  const activeSpot =
    HERO_HOTSPOTS.find((h) => h.id === activeHotspotId) ?? HERO_HOTSPOTS[0];

  const staticFallback = (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#25282C] p-6 text-center">
      <Camera className="h-12 w-12 text-[#E85D04]" />
      <p className="mt-3 font-mono text-xs uppercase tracking-wider text-[#D6D3CD]">
        CW-SOL-4G Solar Camera Pole
      </p>
      <p className="mt-1 max-w-xs text-xs text-[#9C9890]">
        {fallbackReason ?? "4m Galvanized Pole · 4MP Bullet Camera · 100W Solar · Dual-SIM 4G"}
      </p>
    </div>
  );

  return (
    <div
      id="hero-3d-slot"
      className="border border-[#1C1E21] bg-[#1C1E21] p-4 sm:p-5 text-[#F7F6F2]"
    >
      <div className="flex items-center justify-between border-b border-[#32363B] pb-3">
        <span className="font-mono text-xs uppercase tracking-wider text-[#E85D04]">
          Interactive Rig · CW-SOL-4G
        </span>
        <span className="font-mono text-[11px] text-[#9C9890]">
          Drag to rotate · Scroll to zoom
        </span>
      </div>

      <div className="relative mt-3 h-[340px] sm:h-[380px] w-full overflow-hidden border border-[#32363B] bg-[#1C1E21]">
        {canRender3D ? (
          <SceneErrorBoundary fallback={staticFallback}>
            <HeroCameraCanvas
              activeHotspotId={activeHotspotId}
              onSelectHotspot={setActiveHotspotId}
            />
          </SceneErrorBoundary>
        ) : (
          staticFallback
        )}
      </div>

      {/* Clickable Hotspot Selector & Explanation */}
      <div className="mt-3 border border-[#32363B] bg-[#25282C] p-3.5">
        <div className="flex flex-wrap gap-1.5">
          {HERO_HOTSPOTS.map((spot) => {
            const active = spot.id === activeHotspotId;
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => setActiveHotspotId(spot.id)}
                className={`px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  active
                    ? "bg-[#E85D04] text-white font-semibold"
                    : "bg-[#1C1E21] text-[#D6D3CD] hover:text-white"
                }`}
              >
                {spot.label}. {spot.title.split(" ")[0]}
              </button>
            );
          })}
        </div>
        <div className="mt-2.5">
          <p className="text-sm font-semibold text-white">{activeSpot.title}</p>
          <p className="mt-0.5 text-xs text-[#D6D3CD]">{activeSpot.detail}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-[#9C9890]">
        <span>Rental: ₹4,800/mo + GST</span>
        <span>3D Camera: Poly Haven (CC0)</span>
      </div>
    </div>
  );
}

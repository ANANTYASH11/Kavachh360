"use client";

import dynamic from "next/dynamic";
import React, { useEffect, useState } from "react";
import type { GuardEquipmentInfo } from "@/components/GuardModel";
import type { GuardViewMode } from "@/components/ReferenceGuardModel";

const ReferenceGuardModel = dynamic(
  () => import("@/components/ReferenceGuardModel"),
  { ssr: false }
);

const GuardModelFallback = dynamic(() => import("@/components/GuardModel"), {
  ssr: false,
});

class GuardErrorBoundary extends React.Component<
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

export function HeroGuardShowcase({
  equipment,
  viewMode = "front",
  nightVision = false,
}: {
  equipment: GuardEquipmentInfo;
  viewMode?: GuardViewMode;
  nightVision?: boolean;
}) {
  const [mount3D, setMount3D] = useState(false);
  const [useProceduralFallback, setUseProceduralFallback] = useState(false);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      if (!gl) return;
    } catch {
      return;
    }
    setMount3D(true);
  }, []);

  const emptyFallback = <div className="h-full w-full" aria-hidden="true" />;

  return (
    <div id="hero-3d-slot" className="relative h-full w-full">
      {mount3D ? (
        useProceduralFallback ? (
          <GuardErrorBoundary fallback={emptyFallback}>
            <GuardModelFallback
              equipment={equipment}
              initialYaw={viewMode === "side" ? Math.PI * 0.42 : 0}
            />
          </GuardErrorBoundary>
        ) : (
          <GuardErrorBoundary fallback={emptyFallback}>
            <ReferenceGuardModel
              key={viewMode}
              equipment={equipment}
              viewMode={viewMode}
              nightVision={nightVision}
              onLoadError={() => setUseProceduralFallback(true)}
            />
          </GuardErrorBoundary>
        )
      ) : (
        emptyFallback
      )}
    </div>
  );
}

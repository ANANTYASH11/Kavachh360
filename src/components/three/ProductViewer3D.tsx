"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
} from "@react-three/drei";
import { Camera, RotateCw } from "lucide-react";
import { EquipmentModel3D } from "@/components/three/EquipmentModels";

const ProductCanvas = dynamic(
  async () => {
    return function InnerProductCanvas({
      slug,
      modelUrl,
    }: {
      slug?: string | null;
      modelUrl?: string | null;
    }) {
      return (
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [1.55, 0.85, 1.95], fov: 38 }}
          className="h-full w-full"
        >
          {/* Brightly lit soft grey stage so details are clearly visible */}
          <color attach="background" args={["#DFE4EC"]} />
          <ambientLight intensity={0.9} />
          <directionalLight position={[3, 6, 4]} intensity={1.7} castShadow />
          <directionalLight position={[-3, 3, -2]} intensity={0.75} />
          <Suspense fallback={null}>
            <Environment resolution={128} frames={1}>
              <Lightformer
                form="rect"
                intensity={2.2}
                color="#FFFFFF"
                position={[3, 4, 3]}
                scale={[6, 5, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={1.4}
                color="#FFF8EB"
                position={[-3, 2, -2]}
                scale={[5, 4, 1]}
                target={[0, 0, 0]}
              />
            </Environment>
            <EquipmentModel3D slug={slug} modelUrl={modelUrl} />
            <ContactShadows position={[0, -0.72, 0]} opacity={0.35} scale={4.2} blur={2.2} />
          </Suspense>
          <OrbitControls enablePan={false} minDistance={1.1} maxDistance={3.4} />
        </Canvas>
      );
    };
  },
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#DFE4EC] text-[#050a12]">
        <RotateCw className="h-5 w-5 animate-spin text-[#E0A526]" />
        <span className="mt-2 font-mono text-xs">Loading 3D Preview...</span>
      </div>
    ),
  }
);

export function ProductViewer3D({
  name,
  category,
  slug,
  modelUrl,
}: {
  name: string;
  category: string;
  slug?: string | null;
  modelUrl?: string | null;
}) {
  const [canRender, setCanRender] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    try {
      const c = document.createElement("canvas");
      if (c.getContext("webgl2") || c.getContext("webgl")) setCanRender(true);
    } catch {
      setCanRender(false);
    }
  }, []);

  return (
    <div
      id="product-3d-slot"
      className="border border-white/15 bg-[#0b1626] p-5 text-white"
    >
      <div className="flex items-center justify-between border-b border-white/15 pb-3 font-mono text-xs text-white/60">
        <span>{category.replace("_", " ")}</span>
        <span className="text-[var(--accent)]">3D VIEW · DRAG TO ROTATE</span>
      </div>
      <div className="mt-4 aspect-square w-full overflow-hidden border border-white/15 bg-[#DFE4EC]">
        {canRender ? (
          <ProductCanvas slug={slug} modelUrl={modelUrl} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-[#050a12]">
            <Camera className="h-10 w-10 text-[#E0A526]" />
            <p className="mt-3 font-mono text-xs">{name}</p>
          </div>
        )}
      </div>
    </div>
  );
}

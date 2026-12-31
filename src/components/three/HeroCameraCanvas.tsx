"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Html,
  Lightformer,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import gsap from "gsap";

export interface HotspotItem {
  id: string;
  label: string;
  title: string;
  detail: string;
  position: [number, number, number];
}

export const HERO_HOTSPOTS: HotspotItem[] = [
  {
    id: "lens",
    label: "1",
    title: "4MP Varifocal Lens",
    detail: "2560x1440 sensor captures licence plates and gate activity at 88° FOV.",
    position: [0.22, 1.48, 0.24],
  },
  {
    id: "night-vision",
    label: "2",
    title: "30m Smart IR Night Vision",
    detail: "Auto-switching infrared array illuminates zero-light perimeters without glare.",
    position: [0.2, 1.38, 0.2],
  },
  {
    id: "body",
    label: "3",
    title: "IP67 Weatherproof Body",
    detail: "Sealed die-cast aluminium housing built for dust, heat, and monsoon rain.",
    position: [0.06, 1.58, 0.04],
  },
  {
    id: "solar",
    label: "4",
    title: "100W Solar Panel & LiFePO4",
    detail: "Top-mounted monocrystalline panel charges a 40Ah battery for 72h off-grid uptime.",
    position: [-0.05, 2.08, 0.14],
  },
  {
    id: "sim",
    label: "5",
    title: "Dual-SIM 4G/5G Connectivity",
    detail: "Weatherproof NEMA box houses dual-operator LTE/5G router with high-gain antennas.",
    position: [-0.14, 0.88, 0.18],
  },
];

function CameraAssembly({
  activeHotspotId,
  onSelectHotspot,
}: {
  activeHotspotId: string;
  onSelectHotspot: (id: string) => void;
}) {
  const { scene } = useGLTF("/models/security-camera.glb");
  const clonedCamera = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  const rigRef = useRef<THREE.Group>(null);
  const cameraHeadRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (!rigRef.current) return;
    gsap.fromTo(
      rigRef.current.position,
      { y: -0.95 },
      { y: -0.75, duration: 0.9, ease: "power2.out" }
    );
  }, []);

  // Gentle cursor follow on the camera head
  useFrame((state) => {
    if (!cameraHeadRef.current) return;
    const targetRotY = THREE.MathUtils.clamp(state.pointer.x * 0.28, -0.35, 0.35);
    const targetRotX = THREE.MathUtils.clamp(-state.pointer.y * 0.15, -0.2, 0.2);
    cameraHeadRef.current.rotation.y = THREE.MathUtils.lerp(
      cameraHeadRef.current.rotation.y,
      targetRotY,
      0.06
    );
    cameraHeadRef.current.rotation.x = THREE.MathUtils.lerp(
      cameraHeadRef.current.rotation.x,
      targetRotX,
      0.06
    );
  });

  return (
    <group ref={rigRef} position={[0, -0.75, 0]}>
      {/* Galvanized Steel Pole & Weighted Base Plate */}
      <mesh position={[0, 0.02, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.62, 0.04, 0.62]} />
        <meshStandardMaterial color="#3A3F45" metalness={0.7} roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.045, 0.055, 2.05, 24]} />
        <meshStandardMaterial color="#9BA1A6" metalness={0.82} roughness={0.32} />
      </mesh>

      {/* NEMA Weatherproof Junction Box (4G/5G Dual-SIM Router + Battery) */}
      <group position={[-0.12, 0.88, 0.06]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.3, 0.16]} />
          <meshStandardMaterial color="#E6E3DC" metalness={0.2} roughness={0.55} />
        </mesh>
        {/* High-gain 4G/5G Whip Antennas */}
        <mesh position={[-0.07, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.008, 0.01, 0.2, 12]} />
          <meshStandardMaterial color="#1C1E21" metalness={0.3} roughness={0.6} />
        </mesh>
        <mesh position={[0.07, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.008, 0.01, 0.2, 12]} />
          <meshStandardMaterial color="#1C1E21" metalness={0.3} roughness={0.6} />
        </mesh>
        {/* Status LED */}
        <mesh position={[0.08, 0.08, 0.082]}>
          <sphereGeometry args={[0.012, 12, 12]} />
          <meshStandardMaterial color="#E85D04" emissive="#E85D04" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* Top 100W Solar Panel Assembly */}
      <group position={[-0.05, 2.08, -0.04]} rotation={[0.42, 0.15, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.78, 0.03, 0.56]} />
          <meshStandardMaterial color="#2C3035" metalness={0.75} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.017, 0]}>
          <boxGeometry args={[0.72, 0.004, 0.5]} />
          <meshStandardMaterial color="#182A46" metalness={0.6} roughness={0.18} />
        </mesh>
      </group>

      {/* Realistic GLB CCTV Camera mounted on pole bracket */}
      <group ref={cameraHeadRef} position={[0.06, 1.46, 0.04]}>
        <primitive
          object={clonedCamera}
          scale={1.55}
          rotation={[0, Math.PI * 0.2, 0]}
        />
      </group>

      {/* Interactive 3D Hotspots */}
      {HERO_HOTSPOTS.map((spot) => {
        const isActive = spot.id === activeHotspotId;
        return (
          <Html
            key={spot.id}
            position={spot.position}
            center
            zIndexRange={[20, 0]}
          >
            <button
              type="button"
              onClick={() => onSelectHotspot(spot.id)}
              aria-label={`Inspect ${spot.title}`}
              className={`flex h-5 w-5 items-center justify-center rounded-full border font-mono text-[10px] font-bold transition-transform ${
                isActive
                  ? "scale-125 border-white bg-[#E85D04] text-white shadow-md"
                  : "border-[#E85D04] bg-[#1C1E21]/90 text-white hover:scale-110"
              }`}
            >
              {spot.label}
            </button>
          </Html>
        );
      })}
    </group>
  );
}

useGLTF.preload("/models/security-camera.glb");

export default function HeroCameraCanvas({
  activeHotspotId,
  onSelectHotspot,
}: {
  activeHotspotId: string;
  onSelectHotspot: (id: string) => void;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [2.15, 0.95, 2.55], fov: 40, near: 0.1, far: 50 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      className="h-full w-full touch-pan-y"
    >
      <color attach="background" args={["#1C1E21"]} />
      <ambientLight intensity={0.45} />
      <directionalLight
        position={[4, 6, 4]}
        intensity={1.6}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-3, 2, -2]} intensity={0.5} color="#D8E2EC" />

      <Suspense fallback={null}>
        <Environment resolution={256} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#FFF8EE"
            position={[4, 5, 4]}
            scale={[6, 4, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#DCE6F2"
            position={[-4, 3, -3]}
            scale={[6, 4, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="ring"
            intensity={0.7}
            color="#FFFFFF"
            position={[0, 6, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[5, 5, 1]}
          />
        </Environment>
        <CameraAssembly
          activeHotspotId={activeHotspotId}
          onSelectHotspot={onSelectHotspot}
        />
        <ContactShadows
          position={[0, -0.75, 0]}
          opacity={0.45}
          scale={5}
          blur={2.2}
          far={2.5}
        />
      </Suspense>

      <OrbitControls
        enablePan={false}
        minDistance={1.5}
        maxDistance={4.2}
        minPolarAngle={Math.PI * 0.18}
        maxPolarAngle={Math.PI * 0.56}
        target={[0, 0.35, 0]}
      />
    </Canvas>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function MiniBulletCamera({
  pointerRef,
}: {
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const headRef = useRef<THREE.Group>(null);
  const ledRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (headRef.current) {
      const targetYaw = THREE.MathUtils.clamp(pointerRef.current.x * 0.65, -0.65, 0.65);
      const targetPitch = THREE.MathUtils.clamp(-pointerRef.current.y * 0.35, -0.35, 0.35);
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        targetYaw,
        0.1
      );
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        targetPitch,
        0.1
      );
    }
    if (ledRef.current) {
      ledRef.current.emissiveIntensity = Math.sin(t * 4) > 0.15 ? 2.4 : 0.25;
    }
  });

  return (
    <group position={[0, -0.08, 0]}>
      {/* Stand Base */}
      <mesh position={[0, -0.42, -0.04]}>
        <cylinderGeometry args={[0.28, 0.32, 0.06, 24]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* Stand Base Amber Ring */}
      <mesh position={[0, -0.385, -0.04]}>
        <cylinderGeometry args={[0.22, 0.22, 0.015, 24]} />
        <meshStandardMaterial color="#E0A526" metalness={0.4} roughness={0.3} />
      </mesh>
      {/* Vertical Stand Post */}
      <mesh position={[0, -0.18, -0.04]}>
        <cylinderGeometry args={[0.055, 0.065, 0.44, 16]} />
        <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* Swivel Joint */}
      <mesh position={[0, 0.04, -0.04]}>
        <sphereGeometry args={[0.075, 16, 16]} />
        <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.35} />
      </mesh>

      {/* Camera head mounted on top of stand */}
      <group ref={headRef} position={[0, 0.16, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.21, 0.21, 0.66, 24]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.35} metalness={0.1} />
        </mesh>
        {/* Amber accent band */}
        <mesh position={[0, 0, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.216, 0.216, 0.06, 24]} />
          <meshStandardMaterial color="#E0A526" roughness={0.3} metalness={0.3} />
        </mesh>
        {/* Sunshade */}
        <mesh position={[0, 0.08, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.23, 0.23, 0.58, 24, 1, true, -Math.PI * 0.42, Math.PI * 0.84]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} side={THREE.DoubleSide} />
        </mesh>
        {/* Dark lens */}
        <mesh position={[0, 0, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 0.04, 24]} />
          <meshStandardMaterial color="#090d16" roughness={0.15} metalness={0.7} />
        </mesh>
        {/* Blinking red recording LED */}
        <mesh position={[0.1, -0.09, 0.35]}>
          <sphereGeometry args={[0.032, 12, 12]} />
          <meshStandardMaterial
            ref={ledRef}
            color="#ef4444"
            emissive="#ef4444"
            emissiveIntensity={2}
          />
        </mesh>
      </group>
    </group>
  );
}

export default function FloatingCameraWidget() {
  const pointerRef = useRef({ x: -0.25, y: 0 });

  useEffect(() => {
    function onMove(e: PointerEvent) {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerRef.current = { x: nx, y: ny };
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0.42, 0.22, 1.85], fov: 38 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      style={{ width: "84px", height: "84px", pointerEvents: "none" }}
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[2, 3, 4]} intensity={1.6} />
      <MiniBulletCamera pointerRef={pointerRef} />
    </Canvas>
  );
}

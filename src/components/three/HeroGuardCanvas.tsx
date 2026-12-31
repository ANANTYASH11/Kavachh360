"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Html,
  Lightformer,
  useAnimations,
  useGLTF,
} from "@react-three/drei";

export interface HeroEquipmentInfo {
  cameraName: string;
  cameraRent: number;
  routerName: string;
  routerRent: number;
}

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function GuardAndPoleScene({
  equipment,
}: {
  equipment: HeroEquipmentInfo;
}) {
  const guardGltf = useGLTF("/models/guard.glb");
  const poleCamGltf = useGLTF("/models/security-camera.glb");

  const guardGroupRef = useRef<THREE.Group>(null);
  const recLedRef = useRef<THREE.MeshStandardMaterial>(null);
  const [hoveredItem, setHoveredItem] = useState<"camera" | "router" | null>(null);

  const { actions } = useAnimations(guardGltf.animations, guardGroupRef);

  // Locate optional head / camera bones or nodes in the rigged GLB
  const headNode = useMemo(() => {
    let found: THREE.Object3D | null = null;
    guardGltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
      const lower = obj.name.toLowerCase();
      if (!found && (lower.includes("head") || lower.includes("neck"))) {
        found = obj;
      }
    });
    return found as THREE.Object3D | null;
  }, [guardGltf.scene]);

  const poleCameraClone = useMemo(() => {
    const clone = poleCamGltf.scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return clone;
  }, [poleCamGltf.scene]);

  // Play idle / breathing / blinking animation if embedded in guard.glb
  useEffect(() => {
    const firstAction = Object.values(actions)[0];
    if (firstAction) {
      firstAction.reset().fadeIn(0.4).play();
      return () => {
        firstAction.fadeOut(0.3);
      };
    }
  }, [actions]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    // Subtle breathing motion on the guard rig
    if (guardGroupRef.current) {
      guardGroupRef.current.scale.y = 1 + Math.sin(t * 1.8) * 0.008;
    }

    // Head follows cursor within a small angle
    if (headNode) {
      const targetY = THREE.MathUtils.clamp(state.pointer.x * 0.22, -0.24, 0.24);
      const targetX = THREE.MathUtils.clamp(-state.pointer.y * 0.12, -0.14, 0.14);
      headNode.rotation.y = THREE.MathUtils.lerp(headNode.rotation.y, targetY, 0.08);
      headNode.rotation.x = THREE.MathUtils.lerp(headNode.rotation.x, targetX, 0.08);
    }

    // Blinking red recording light
    if (recLedRef.current) {
      recLedRef.current.emissiveIntensity = Math.sin(t * 4.5) > 0 ? 2.4 : 0.2;
    }
  });

  return (
    <group position={[0, -1.05, 0]}>
      {/* Solar Camera Pole standing behind the guard */}
      <group position={[-0.75, 0, -0.95]}>
        <mesh position={[0, 0.02, 0]} receiveShadow castShadow>
          <boxGeometry args={[0.45, 0.04, 0.45]} />
          <meshStandardMaterial color="#3A3F45" metalness={0.6} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.035, 0.045, 2.65, 20]} />
          <meshStandardMaterial color="#9BA1A6" metalness={0.75} roughness={0.35} />
        </mesh>
        <group position={[0, 2.66, 0]} rotation={[0.38, 0.2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.68, 0.025, 0.48]} />
            <meshStandardMaterial color="#2C3035" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.015, 0]}>
            <boxGeometry args={[0.62, 0.004, 0.42]} />
            <meshStandardMaterial color="#182A46" metalness={0.5} roughness={0.2} />
          </mesh>
        </group>
        <group position={[0.05, 2.15, 0.05]}>
          <primitive object={poleCameraClone} scale={1.15} rotation={[0, Math.PI * 0.15, 0]} />
          {/* Blinking red recording LED on pole camera */}
          <mesh position={[0.14, 0.04, 0.16]}>
            <sphereGeometry args={[0.012, 10, 10]} />
            <meshStandardMaterial
              ref={recLedRef}
              color="#DC2626"
              emissive="#DC2626"
              emissiveIntensity={2}
            />
          </mesh>
        </group>
      </group>

      {/* Rigged Guard Character from /public/models/guard.glb */}
      <group
        ref={guardGroupRef}
        onPointerOver={(e) => {
          e.stopPropagation();
          const name = e.object.name.toLowerCase();
          if (name.includes("cam") || name.includes("cctv")) setHoveredItem("camera");
          else if (name.includes("router") || name.includes("wifi")) setHoveredItem("router");
        }}
        onPointerOut={() => setHoveredItem(null)}
      >
        <primitive object={guardGltf.scene} />
      </group>

      {/* Hover Tooltip from DB */}
      {hoveredItem && (
        <Html position={[hoveredItem === "camera" ? -0.45 : 0.45, 1.35, 0.35]} center>
          <div className="whitespace-nowrap border border-[#1C1E21] bg-white px-3 py-2 text-xs shadow-md">
            <p className="font-bold text-[#1C1E21]">
              {hoveredItem === "camera" ? equipment.cameraName : equipment.routerName}
            </p>
            <p className="font-mono text-[#E85D04]">
              From{" "}
              {formatInr(
                hoveredItem === "camera" ? equipment.cameraRent : equipment.routerRent
              )}
              /mo
            </p>
          </div>
        </Html>
      )}
    </group>
  );
}

export default function HeroGuardCanvas({
  equipment,
}: {
  equipment: HeroEquipmentInfo;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 0.35, 3.35], fov: 36, near: 0.1, far: 50 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.6} />
      {/* Cool-white front-left key light */}
      <directionalLight
        position={[-3, 5, 4]}
        intensity={1.45}
        color="#F8FAFC"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      {/* Safety-orange rim light from right-rear */}
      <directionalLight position={[3.5, 2.5, -2.5]} intensity={1.1} color="#E85D04" />
      <directionalLight position={[0, 2, -4]} intensity={0.4} color="#DCE6F2" />

      <Suspense fallback={null}>
        <Environment resolution={256} frames={1}>
          <Lightformer
            form="rect"
            intensity={1.8}
            color="#FFF8EE"
            position={[4, 5, 4]}
            scale={[6, 4, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.0}
            color="#DCE6F2"
            position={[-4, 3, -3]}
            scale={[6, 4, 1]}
            target={[0, 0, 0]}
          />
        </Environment>
        <GuardAndPoleScene equipment={equipment} />
        <ContactShadows
          position={[0, -1.05, 0]}
          opacity={0.35}
          scale={5}
          blur={2.4}
          far={2.5}
        />
      </Suspense>
    </Canvas>
  );
}

"use client";

import { Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Html,
  Lightformer,
  OrbitControls,
  RoundedBox,
} from "@react-three/drei";

export interface GuardEquipmentInfo {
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

function GuardAndPoleAssembly({
  equipment,
  initialYaw = 0,
}: {
  equipment: GuardEquipmentInfo;
  initialYaw?: number;
}) {
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const heldLedRef = useRef<THREE.MeshStandardMaterial>(null);
  const poleLedRef = useRef<THREE.MeshStandardMaterial>(null);
  const [hovered, setHovered] = useState<"camera" | "router" | null>(null);

  // Smooth LatheGeometry for White Hard Hat dome
  const hardHatGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.16),
      new THREE.Vector2(0.08, 0.155),
      new THREE.Vector2(0.15, 0.125),
      new THREE.Vector2(0.205, 0.065),
      new THREE.Vector2(0.215, 0.0),
      new THREE.Vector2(0.265, -0.015), // front/side brim flare
      new THREE.Vector2(0.265, -0.028),
      new THREE.Vector2(0.195, -0.02),
    ];
    return new THREE.LatheGeometry(pts, 36);
  }, []);

  // Smooth LatheGeometry for Bullet Camera Hood
  const camHoodGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.048, -0.06),
      new THREE.Vector2(0.052, 0.0),
      new THREE.Vector2(0.056, 0.07),
      new THREE.Vector2(0.048, 0.07),
      new THREE.Vector2(0.046, -0.055),
    ];
    return new THREE.LatheGeometry(pts, 28);
  }, []);

  // Smooth TubeGeometry for Indian Moustache
  const moustacheGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.065, -0.012, 0.005),
      new THREE.Vector3(-0.032, 0.006, 0.022),
      new THREE.Vector3(0.0, 0.003, 0.026),
      new THREE.Vector3(0.032, 0.006, 0.022),
      new THREE.Vector3(0.065, -0.012, 0.005),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.011, 10, false);
  }, []);

  // Smooth TubeGeometry for Friendly Smile
  const smileGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.038, 0.008, 0),
      new THREE.Vector3(0, -0.004, 0.006),
      new THREE.Vector3(0.038, 0.008, 0),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.0055, 8, false);
  }, []);

  // Smooth TubeGeometry for Eyebrows
  const browGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.03, -0.004, 0),
      new THREE.Vector3(0, 0.006, 0.004),
      new THREE.Vector3(0.03, -0.004, 0),
    ]);
    return new THREE.TubeGeometry(curve, 12, 0.007, 8, false);
  }, []);

  // Smooth ExtrudeGeometry for Safety-Orange Reflective Vest (with V-neck)
  const vestGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.21, -0.26);
    shape.lineTo(0.21, -0.26);
    shape.lineTo(0.22, 0.22);
    shape.lineTo(0.11, 0.26);
    shape.lineTo(0.0, 0.06); // V-neck center
    shape.lineTo(-0.11, 0.26);
    shape.lineTo(-0.22, 0.22);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.23,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 4,
    });
    geo.center();
    return geo;
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    // 1. Subtle breathing on upper body
    if (torsoRef.current) {
      const breath = Math.sin(t * 1.9);
      torsoRef.current.scale.y = 1 + breath * 0.014;
      torsoRef.current.scale.x = 1 + breath * 0.008;
      torsoRef.current.position.y = 1.24 + breath * 0.006;
    }

    // 2. Smooth head movement towards cursor
    if (headRef.current) {
      const targetY = THREE.MathUtils.clamp(state.pointer.x * 0.3, -0.32, 0.32);
      const targetX = THREE.MathUtils.clamp(-state.pointer.y * 0.16, -0.18, 0.18);
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        targetY,
        0.08
      );
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        targetX,
        0.08
      );
    }

    // 3. Natural periodic blinking (every ~3.8s)
    const cycle = t % 3.8;
    const blinkScaleY = cycle > 3.65 ? Math.max(0.08, Math.abs(Math.sin((cycle - 3.65) * 21))) : 1;
    if (leftEyeRef.current) leftEyeRef.current.scale.y = blinkScaleY;
    if (rightEyeRef.current) rightEyeRef.current.scale.y = blinkScaleY;

    // 4. Blinking red recording light on held camera & pole camera
    const recPulse = Math.sin(t * 5.0) > 0 ? 2.4 : 0.15;
    if (heldLedRef.current) heldLedRef.current.emissiveIntensity = recPulse;
    if (poleLedRef.current) poleLedRef.current.emissiveIntensity = recPulse;
  });

  const skinMat = { color: "#C68652", roughness: 0.78, metalness: 0.02 };
  const uniformMat = { color: "#1C1E21", roughness: 0.86, metalness: 0.04 };
  const vestMat = { color: "#E85D04", roughness: 0.65, metalness: 0.05 };
  const reflectiveMat = { color: "#EFECE6", roughness: 0.35, metalness: 0.25 };
  const bootMat = { color: "#272A2E", roughness: 0.8, metalness: 0.05 };

  return (
    <group position={[0, -1.18, 0]} rotation={[0, initialYaw, 0]}>
      {/* =====================================================================
          SOLAR CAMERA POLE STANDING BEHIND GUARD
         ===================================================================== */}
      <group position={[-0.92, 0, -0.82]}>
        <RoundedBox args={[0.46, 0.045, 0.46]} radius={0.015} position={[0, 0.022, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#3A3F45" roughness={0.6} metalness={0.45} />
        </RoundedBox>
        <mesh position={[0, 1.32, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.036, 0.044, 2.6, 24]} />
          <meshStandardMaterial color="#9BA1A6" roughness={0.4} metalness={0.65} />
        </mesh>
        {/* NEMA 4G/5G Box on Pole */}
        <RoundedBox args={[0.2, 0.26, 0.14]} radius={0.02} position={[0.08, 1.28, 0.04]} castShadow>
          <meshStandardMaterial color="#E6E3DC" roughness={0.6} metalness={0.1} />
        </RoundedBox>
        <mesh position={[0.03, 1.49, 0.04]} castShadow>
          <capsuleGeometry args={[0.007, 0.14, 6, 10]} />
          <meshStandardMaterial color="#1C1E21" roughness={0.7} />
        </mesh>
        <mesh position={[0.13, 1.49, 0.04]} castShadow>
          <capsuleGeometry args={[0.007, 0.14, 6, 10]} />
          <meshStandardMaterial color="#1C1E21" roughness={0.7} />
        </mesh>
        {/* Pole Camera */}
        <group position={[0.09, 2.15, 0.09]} rotation={[0.15, 0.2, 0]}>
          <RoundedBox args={[0.11, 0.1, 0.22]} radius={0.022} castShadow>
            <meshStandardMaterial color="#F1EFEA" roughness={0.55} />
          </RoundedBox>
          <mesh position={[0, 0, 0.115]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.038, 0.038, 0.02, 20]} />
            <meshStandardMaterial color="#1C1E21" roughness={0.4} />
          </mesh>
          <mesh position={[0.035, 0.025, 0.115]}>
            <sphereGeometry args={[0.009, 10, 10]} />
            <meshStandardMaterial ref={poleLedRef} color="#DC2626" emissive="#DC2626" emissiveIntensity={2} />
          </mesh>
        </group>
        {/* Top 100W Solar Panel */}
        <group position={[0, 2.63, 0]} rotation={[0.42, 0.15, 0]}>
          <RoundedBox args={[0.68, 0.03, 0.48]} radius={0.01} castShadow>
            <meshStandardMaterial color="#2C3035" roughness={0.45} metalness={0.55} />
          </RoundedBox>
          <RoundedBox args={[0.62, 0.01, 0.42]} radius={0.005} position={[0, 0.014, 0]}>
            <meshStandardMaterial color="#1B2E4B" roughness={0.25} metalness={0.4} />
          </RoundedBox>
        </group>
      </group>

      {/* =====================================================================
          STYLIZED INDIAN SECURITY GUARD (Anchored at y = 0)
         ===================================================================== */}
      {/* Boots (y = 0 to 0.18) */}
      {[-0.115, 0.115].map((xPos, i) => (
        <group key={i} position={[xPos, 0, 0.02]}>
          {/* Boot Sole */}
          <RoundedBox args={[0.135, 0.045, 0.23]} radius={0.02} position={[0, 0.022, 0.02]} castShadow receiveShadow>
            <meshStandardMaterial color="#141618" roughness={0.9} />
          </RoundedBox>
          {/* Boot Upper & Ankle */}
          <RoundedBox args={[0.12, 0.13, 0.18]} radius={0.04} position={[0, 0.095, 0.01]} castShadow>
            <meshStandardMaterial {...bootMat} />
          </RoundedBox>
          <mesh position={[0, 0.15, -0.01]} castShadow>
            <cylinderGeometry args={[0.064, 0.066, 0.1, 20]} />
            <meshStandardMaterial {...bootMat} />
          </mesh>
        </group>
      ))}

      {/* Legs (Charcoal Trousers, overlapping boots at y=0.16 up to pelvis y=0.92) */}
      {[-0.115, 0.115].map((xPos, i) => (
        <mesh key={i} position={[xPos, 0.54, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.088, 0.62, 12, 24]} />
          <meshStandardMaterial {...uniformMat} />
        </mesh>
      ))}

      {/* Pelvis / Hip Bridge (prevents any leg-to-torso gap) */}
      <RoundedBox args={[0.38, 0.2, 0.23]} radius={0.08} position={[0, 0.9, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...uniformMat} />
      </RoundedBox>

      {/* Breathing Upper Body Group (Torso + Vest + Arms + Props + Head) */}
      <group ref={torsoRef} position={[0, 1.24, 0]}>
        {/* Inner Charcoal Uniform Shirt */}
        <RoundedBox args={[0.42, 0.54, 0.24]} radius={0.09} position={[0, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial {...uniformMat} />
        </RoundedBox>

        {/* Orange Reflective Vest (ExtrudeGeometry) */}
        <mesh geometry={vestGeo} position={[0, -0.01, 0.005]} castShadow receiveShadow>
          <meshStandardMaterial {...vestMat} />
        </mesh>

        {/* Reflective Vest Horizontal Strips */}
        <RoundedBox args={[0.47, 0.042, 0.285]} radius={0.015} position={[0, -0.06, 0.005]}>
          <meshStandardMaterial {...reflectiveMat} />
        </RoundedBox>
        <RoundedBox args={[0.47, 0.042, 0.285]} radius={0.015} position={[0, -0.15, 0.005]}>
          <meshStandardMaterial {...reflectiveMat} />
        </RoundedBox>

        {/* Neck (seated inside collar) */}
        <mesh position={[0, 0.3, 0]} castShadow>
          <capsuleGeometry args={[0.065, 0.1, 10, 20]} />
          <meshStandardMaterial {...skinMat} />
        </mesh>

        {/* ===================================================================
            HEAD (Follows Cursor)
           =================================================================== */}
        <group ref={headRef} position={[0, 0.44, 0]}>
          {/* Skull */}
          <mesh scale={[0.96, 1.08, 0.98]} castShadow receiveShadow>
            <sphereGeometry args={[0.19, 32, 32]} />
            <meshStandardMaterial {...skinMat} />
          </mesh>

          {/* Ears */}
          <mesh position={[-0.185, 0, -0.01]} scale={[0.55, 0.9, 0.65]} castShadow>
            <sphereGeometry args={[0.045, 16, 16]} />
            <meshStandardMaterial {...skinMat} />
          </mesh>
          <mesh position={[0.185, 0, -0.01]} scale={[0.55, 0.9, 0.65]} castShadow>
            <sphereGeometry args={[0.045, 16, 16]} />
            <meshStandardMaterial {...skinMat} />
          </mesh>

          {/* Dark Hair Back & Sideburns */}
          <mesh position={[0, 0.04, -0.035]} scale={[0.98, 0.96, 0.94]} castShadow>
            <sphereGeometry args={[0.192, 28, 28]} />
            <meshStandardMaterial color="#1A1B1E" roughness={0.85} />
          </mesh>

          {/* Nose */}
          <mesh position={[0, -0.015, 0.185]} rotation={[0.25, 0, 0]} castShadow>
            <capsuleGeometry args={[0.022, 0.028, 8, 12]} />
            <meshStandardMaterial color="#B87644" roughness={0.78} />
          </mesh>

          {/* Eyes (Blinking) */}
          <group position={[-0.064, 0.028, 0.165]}>
            <mesh ref={leftEyeRef}>
              <sphereGeometry args={[0.024, 16, 16]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
              <mesh position={[0, 0, 0.015]}>
                <sphereGeometry args={[0.013, 14, 14]} />
                <meshStandardMaterial color="#1C1E21" roughness={0.2} />
              </mesh>
            </mesh>
          </group>
          <group position={[0.064, 0.028, 0.165]}>
            <mesh ref={rightEyeRef}>
              <sphereGeometry args={[0.024, 16, 16]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
              <mesh position={[0, 0, 0.015]}>
                <sphereGeometry args={[0.013, 14, 14]} />
                <meshStandardMaterial color="#1C1E21" roughness={0.2} />
              </mesh>
            </mesh>
          </group>

          {/* Eyebrows */}
          <mesh geometry={browGeo} position={[-0.065, 0.068, 0.172]} rotation={[0, 0, 0.06]}>
            <meshStandardMaterial color="#1A1B1E" roughness={0.8} />
          </mesh>
          <mesh geometry={browGeo} position={[0.065, 0.068, 0.172]} rotation={[0, 0, -0.06]}>
            <meshStandardMaterial color="#1A1B1E" roughness={0.8} />
          </mesh>

          {/* Indian Moustache */}
          <mesh geometry={moustacheGeo} position={[0, -0.054, 0.164]}>
            <meshStandardMaterial color="#1A1B1E" roughness={0.8} />
          </mesh>

          {/* Friendly Smile */}
          <mesh geometry={smileGeo} position={[0, -0.088, 0.166]}>
            <meshStandardMaterial color="#7C3F2C" roughness={0.7} />
          </mesh>

          {/* White Hard Hat (LatheGeometry + Top Ridge) */}
          <group position={[0, 0.095, 0.01]} rotation={[-0.08, 0, 0]}>
            <mesh geometry={hardHatGeo} castShadow receiveShadow>
              <meshStandardMaterial color="#FAF9F6" roughness={0.38} metalness={0.05} />
            </mesh>
            <RoundedBox args={[0.045, 0.035, 0.34]} radius={0.015} position={[0, 0.155, -0.01]}>
              <meshStandardMaterial color="#F3F2EE" roughness={0.38} />
            </RoundedBox>
          </group>
        </group>

        {/* ===================================================================
            LEFT ARM + HAND + HELD CCTV BULLET CAMERA
           =================================================================== */}
        <group position={[-0.25, 0.19, 0]}>
          {/* Shoulder Joint */}
          <mesh castShadow>
            <sphereGeometry args={[0.078, 16, 16]} />
            <meshStandardMaterial {...uniformMat} />
          </mesh>
          {/* Upper Arm */}
          <mesh position={[-0.06, -0.14, 0.02]} rotation={[0.15, 0, -0.25]} castShadow>
            <capsuleGeometry args={[0.065, 0.22, 10, 18]} />
            <meshStandardMaterial {...uniformMat} />
          </mesh>
          {/* Forearm */}
          <mesh position={[-0.12, -0.24, 0.15]} rotation={[1.25, 0, -0.2]} castShadow>
            <capsuleGeometry args={[0.058, 0.22, 10, 18]} />
            <meshStandardMaterial {...uniformMat} />
          </mesh>
          {/* Hand */}
          <mesh position={[-0.15, -0.21, 0.28]} castShadow>
            <sphereGeometry args={[0.058, 16, 16]} />
            <meshStandardMaterial {...skinMat} />
          </mesh>

          {/* Held CCTV Bullet Camera */}
          <group
            position={[-0.17, -0.14, 0.34]}
            rotation={[0.05, 0.25, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHovered("camera");
            }}
            onPointerOut={() => setHovered(null)}
          >
            <RoundedBox args={[0.11, 0.1, 0.2]} radius={0.022} castShadow>
              <meshStandardMaterial color="#F1EFEA" roughness={0.55} />
            </RoundedBox>
            <mesh geometry={camHoodGeo} position={[0, 0.005, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color="#E2DFD7" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0, 0.11]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.036, 0.036, 0.02, 20]} />
              <meshStandardMaterial color="#1C1E21" roughness={0.3} />
            </mesh>
            <mesh position={[0.032, 0.024, 0.11]}>
              <sphereGeometry args={[0.009, 10, 10]} />
              <meshStandardMaterial ref={heldLedRef} color="#DC2626" emissive="#DC2626" emissiveIntensity={2} />
            </mesh>
          </group>
        </group>

        {/* ===================================================================
            RIGHT ARM + HAND + HELD WIFI ROUTER
           =================================================================== */}
        <group position={[0.25, 0.19, 0]}>
          {/* Shoulder Joint */}
          <mesh castShadow>
            <sphereGeometry args={[0.078, 16, 16]} />
            <meshStandardMaterial {...uniformMat} />
          </mesh>
          {/* Upper Arm */}
          <mesh position={[0.06, -0.14, 0.02]} rotation={[0.15, 0, 0.25]} castShadow>
            <capsuleGeometry args={[0.065, 0.22, 10, 18]} />
            <meshStandardMaterial {...uniformMat} />
          </mesh>
          {/* Forearm */}
          <mesh position={[0.12, -0.24, 0.15]} rotation={[1.25, 0, 0.2]} castShadow>
            <capsuleGeometry args={[0.058, 0.22, 10, 18]} />
            <meshStandardMaterial {...uniformMat} />
          </mesh>
          {/* Hand */}
          <mesh position={[0.15, -0.21, 0.28]} castShadow>
            <sphereGeometry args={[0.058, 16, 16]} />
            <meshStandardMaterial {...skinMat} />
          </mesh>

          {/* Held Industrial 4G/5G WiFi Router */}
          <group
            position={[0.16, -0.14, 0.31]}
            rotation={[0.08, -0.25, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHovered("router");
            }}
            onPointerOut={() => setHovered(null)}
          >
            <RoundedBox args={[0.16, 0.11, 0.07]} radius={0.015} castShadow>
              <meshStandardMaterial color="#1C1E21" roughness={0.6} metalness={0.15} />
            </RoundedBox>
            <mesh position={[-0.05, 0.12, -0.01]} rotation={[0, 0, 0.06]} castShadow>
              <capsuleGeometry args={[0.007, 0.14, 6, 10]} />
              <meshStandardMaterial color="#2C3035" roughness={0.5} />
            </mesh>
            <mesh position={[0.05, 0.12, -0.01]} rotation={[0, 0, -0.06]} castShadow>
              <capsuleGeometry args={[0.007, 0.14, 6, 10]} />
              <meshStandardMaterial color="#2C3035" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0, 0.036]}>
              <sphereGeometry args={[0.009, 10, 10]} />
              <meshStandardMaterial color="#E85D04" emissive="#E85D04" emissiveIntensity={1.6} />
            </mesh>
          </group>
        </group>
      </group>

      {/* DB-Driven Hover Tooltip */}
      {hovered && (
        <Html position={[hovered === "camera" ? -0.45 : 0.45, 1.55, 0.45]} center>
          <div className="whitespace-nowrap border border-[#1C1E21] bg-white px-3 py-2 text-xs shadow-md">
            <p className="font-bold text-[#1C1E21]">
              {hovered === "camera" ? equipment.cameraName : equipment.routerName}
            </p>
            <p className="font-mono text-[#E85D04]">
              From {formatInr(hovered === "camera" ? equipment.cameraRent : equipment.routerRent)}/mo
            </p>
          </div>
        </Html>
      )}
    </group>
  );
}

export default function GuardModel({
  equipment,
  initialYaw = 0,
}: {
  equipment: GuardEquipmentInfo;
  initialYaw?: number;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 0.25, 3.85], fov: 36, near: 0.1, far: 50 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      className="h-full w-full touch-pan-y"
    >
      <ambientLight intensity={0.62} />
      {/* Cool-white front-left key light */}
      <directionalLight
        position={[-3, 5, 4]}
        intensity={1.4}
        color="#F8FAFC"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      {/* Subtle safety-orange rim light from right-rear */}
      <directionalLight position={[3.5, 2.5, -2.5]} intensity={1.05} color="#E85D04" />
      <directionalLight position={[0, 2, -4]} intensity={0.35} color="#DCE6F2" />

      <Suspense fallback={null}>
        <Environment resolution={128} frames={1}>
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#FFF8EE"
            position={[-4, 5, 4]}
            scale={[6, 4, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.9}
            color="#DCE6F2"
            position={[4, 3, -3]}
            scale={[6, 4, 1]}
            target={[0, 0, 0]}
          />
        </Environment>

        <GuardAndPoleAssembly equipment={equipment} initialYaw={initialYaw} />

        <ContactShadows
          position={[0, -1.18, 0]}
          opacity={0.35}
          scale={5.5}
          blur={2.2}
          far={2.8}
        />
      </Suspense>

      {/* Let visitors rotate slightly without blocking vertical page scrolling */}
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minAzimuthAngle={-Math.PI * 0.4}
        maxAzimuthAngle={Math.PI * 0.4}
        minPolarAngle={Math.PI * 0.35}
        maxPolarAngle={Math.PI * 0.52}
        target={[0, 0.05, 0]}
      />
    </Canvas>
  );
}

"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  OrbitControls,
} from "@react-three/drei";
import { EquipmentModel3D } from "@/components/three/EquipmentModels";

export interface PlannerDeviceType {
  id: string;
  slug: string;
  name: string;
  category: string;
  baseMonthlyRate: number;
  modelUrl?: string | null;
  cameraFovDeg: number | null;
  cameraRangeMeters: number | null;
  wifiRangeMeters: number | null;
}

export interface PlacedDevice {
  uid: string;
  serviceSlug: string;
  modelUrl?: string | null;
  label: string;
  kind: "camera" | "wifi";
  x: number; // meters (-22 to 22)
  z: number; // meters (-16 to 16)
  rotationDeg: number; // yaw in degrees
  fovDeg: number;
  rangeMeters: number;
}

function ConstructionSiteGeometry({ isNight }: { isNight: boolean }) {
  const wallColor = isNight ? "#52565C" : "#C9C4BA";
  const groundColor = isNight ? "#2B2D30" : "#B5AA99";

  return (
    <group>
      {/* Ground slab */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[52, 40]} />
        <meshStandardMaterial color={groundColor} roughness={0.95} />
      </mesh>

      {/* Subtle yard grid */}
      <gridHelper args={[48, 24, "#8A857C", "#9E998F"]} position={[0, 0.01, 0]} />

      {/* Boundary Walls (North, East, West, and South with Gate gap) */}
      <mesh position={[0, 1.2, -16]} castShadow receiveShadow>
        <boxGeometry args={[44, 2.4, 0.35]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      <mesh position={[-22, 1.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.35, 2.4, 32]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      <mesh position={[22, 1.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.35, 2.4, 32]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      {/* South Wall Left & Right of Main Gate */}
      <mesh position={[-12.5, 1.2, 16]} castShadow receiveShadow>
        <boxGeometry args={[19, 2.4, 0.35]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      <mesh position={[12.5, 1.2, 16]} castShadow receiveShadow>
        <boxGeometry args={[19, 2.4, 0.35]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>

      {/* Main Entry Gate Pillars & Barrier */}
      <group position={[0, 0, 16]}>
        <mesh position={[-3.1, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 3, 0.5]} />
          <meshStandardMaterial color="#1C1E21" roughness={0.6} />
        </mesh>
        <mesh position={[3.1, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 3, 0.5]} />
          <meshStandardMaterial color="#1C1E21" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.0, 0]} castShadow>
          <boxGeometry args={[5.8, 0.12, 0.12]} />
          <meshStandardMaterial color="#E85D04" roughness={0.4} />
        </mesh>
      </group>

      {/* Site Office (Modular Container) */}
      <group position={[-14, 0, 8]}>
        <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.5, 2.8, 3.0]} />
          <meshStandardMaterial color="#E2DFD7" roughness={0.6} metalness={0.15} />
        </mesh>
        {/* Office Door & Window */}
        <mesh position={[1.5, 1.1, 1.52]}>
          <boxGeometry args={[1.0, 2.1, 0.05]} />
          <meshStandardMaterial color="#3A3F45" />
        </mesh>
        <mesh position={[-1.2, 1.5, 1.52]}>
          <boxGeometry args={[1.8, 1.0, 0.05]} />
          <meshStandardMaterial
            color={isNight ? "#FDE68A" : "#64748B"}
            emissive={isNight ? "#F59E0B" : "#000000"}
            emissiveIntensity={isNight ? 0.8 : 0}
          />
        </mesh>
      </group>

      {/* Material Storage Yard (Steel & Cement Shed - casts blind-spot shadow) */}
      <group position={[12, 0, -6]}>
        <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[9, 3.2, 6]} />
          <meshStandardMaterial color="#70757D" roughness={0.7} metalness={0.3} />
        </mesh>
        {/* Stacked Rebar / Pallets */}
        <mesh position={[-6.2, 0.6, 1]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 1.2, 3.5]} />
          <meshStandardMaterial color="#A16207" roughness={0.85} />
        </mesh>
      </group>

      {/* Tower Crane */}
      <group position={[0, 0, -4]}>
        {/* Mast */}
        <mesh position={[0, 7, 0]} castShadow>
          <boxGeometry args={[1.1, 14, 1.1]} />
          <meshStandardMaterial color="#E85D04" roughness={0.5} metalness={0.3} />
        </mesh>
        {/* Jib */}
        <mesh position={[3.5, 13.6, 0]} castShadow>
          <boxGeometry args={[14, 0.7, 0.8]} />
          <meshStandardMaterial color="#E85D04" roughness={0.5} metalness={0.3} />
        </mesh>
        {/* Counterweight */}
        <mesh position={[-3.2, 13.5, 0]} castShadow>
          <boxGeometry args={[2.2, 1.1, 1.2]} />
          <meshStandardMaterial color="#3A3F45" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

function PlacedDeviceMesh({
  device,
  isSelected,
  isNight,
  onSelect,
}: {
  device: PlacedDevice;
  isSelected: boolean;
  isNight: boolean;
  onSelect: (uid: string) => void;
}) {
  const rotRad = (device.rotationDeg * Math.PI) / 180;

  // Coverage cone geometry scaled to DB specs (1 Three.js unit = 1 meter)
  const coneRadius = useMemo(() => {
    const halfFovRad = ((device.fovDeg / 2) * Math.PI) / 180;
    return Math.tan(halfFovRad) * device.rangeMeters * 0.45;
  }, [device.fovDeg, device.rangeMeters]);

  return (
    <group
      position={[device.x, 0, device.z]}
      rotation={[0, rotRad, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(device.uid);
      }}
    >
      {/* Pole */}
      <mesh position={[0, 1.8, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 3.6, 12]} />
        <meshStandardMaterial color={isSelected ? "#E85D04" : "#9BA1A6"} metalness={0.7} />
      </mesh>

      {device.kind === "camera" ? (
        <>
          <group position={[0, 3.5, 0.15]} scale={1.15}>
            <EquipmentModel3D slug={device.serviceSlug} modelUrl={device.modelUrl} />
          </group>
          {/* Coverage Cone projected along +Z */}
          <mesh
            position={[0, 0.15, device.rangeMeters * 0.35]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <coneGeometry args={[coneRadius, device.rangeMeters * 0.7, 24, 1, true]} />
            <meshBasicMaterial
              color={isNight ? "#F97316" : "#E85D04"}
              transparent
              opacity={isSelected ? 0.32 : 0.18}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </>
      ) : (
        <>
          {/* Distinct 3D WiFi Unit */}
          <group position={[0, 3.4, 0]} scale={0.9}>
            <EquipmentModel3D slug={device.serviceSlug} modelUrl={device.modelUrl} />
          </group>
          {/* WiFi Coverage Ring on Ground */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
            <ringGeometry args={[Math.max(1, device.rangeMeters * 0.32 - 0.3), device.rangeMeters * 0.32, 48]} />
            <meshBasicMaterial
              color="#0284C7"
              transparent
              opacity={isSelected ? 0.55 : 0.3}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
            <circleGeometry args={[device.rangeMeters * 0.32, 48]} />
            <meshBasicMaterial
              color="#0284C7"
              transparent
              opacity={0.1}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </>
      )}

      {/* Selection ring */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <ringGeometry args={[0.55, 0.75, 24]} />
          <meshBasicMaterial color="#E85D04" side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

function CameraController({
  povDevice,
  orbitRef,
}: {
  povDevice: PlacedDevice | null;
  orbitRef: React.RefObject<any>;
}) {
  const { camera } = useThree();
  const prevPos = useRef<THREE.Vector3 | null>(null);

  useEffect(() => {
    if (povDevice) {
      if (!prevPos.current) {
        prevPos.current = camera.position.clone();
      }
      const rad = (povDevice.rotationDeg * Math.PI) / 180;
      const eye = new THREE.Vector3(povDevice.x, 3.5, povDevice.z);
      const look = new THREE.Vector3(
        povDevice.x + Math.sin(rad) * 14,
        1.2,
        povDevice.z + Math.cos(rad) * 14
      );
      camera.position.copy(eye);
      camera.lookAt(look);
      if (orbitRef.current) {
        orbitRef.current.target.copy(look);
        orbitRef.current.enabled = false;
      }
    } else {
      if (prevPos.current) {
        camera.position.copy(prevPos.current);
        prevPos.current = null;
      }
      if (orbitRef.current) {
        orbitRef.current.target.set(0, 1, 0);
        orbitRef.current.enabled = true;
      }
    }
  }, [povDevice, camera, orbitRef]);

  useFrame(() => {
    if (povDevice && orbitRef.current) {
      const rad = (povDevice.rotationDeg * Math.PI) / 180;
      camera.position.set(povDevice.x, 3.5, povDevice.z);
      camera.lookAt(
        povDevice.x + Math.sin(rad) * 14,
        1.2,
        povDevice.z + Math.cos(rad) * 14
      );
    }
  });

  return null;
}

export default function SitePlannerCanvas({
  devices,
  selectedUid,
  isNight,
  povUid,
  onSelect,
  onMoveSelected,
}: {
  devices: PlacedDevice[];
  selectedUid: string | null;
  isNight: boolean;
  povUid: string | null;
  onSelect: (uid: string) => void;
  onMoveSelected: (x: number, z: number) => void;
}) {
  const orbitRef = useRef<any>(null);
  const povDevice = devices.find((d) => d.uid === povUid) ?? null;

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [24, 22, 28], fov: 42, near: 0.2, far: 160 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      className="h-full w-full"
    >
      <color attach="background" args={[isNight ? "#0F172A" : "#E5E2DC"]} />
      <ambientLight intensity={isNight ? 0.22 : 0.65} />
      <directionalLight
        position={[18, 28, 16]}
        intensity={isNight ? 0.35 : 1.5}
        color={isNight ? "#93C5FD" : "#FFFBEB"}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
      />

      <Suspense fallback={null}>
        <Environment resolution={128} frames={1}>
          <Lightformer
            form="rect"
            intensity={isNight ? 0.4 : 1.4}
            color={isNight ? "#3B82F6" : "#FFF8EE"}
            position={[10, 15, 10]}
            scale={[14, 8, 1]}
            target={[0, 0, 0]}
          />
        </Environment>

        {/* Clickable ground plane to move selected device */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.02, 0]}
          onClick={(e) => {
            if (povUid) return;
            e.stopPropagation();
            const clampedX = Math.max(-20, Math.min(20, Math.round(e.point.x)));
            const clampedZ = Math.max(-14, Math.min(14, Math.round(e.point.z)));
            onMoveSelected(clampedX, clampedZ);
          }}
        >
          <planeGeometry args={[44, 32]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>

        <ConstructionSiteGeometry isNight={isNight} />

        {devices.map((dev) => (
          <PlacedDeviceMesh
            key={dev.uid}
            device={dev}
            isSelected={dev.uid === selectedUid}
            isNight={isNight}
            onSelect={onSelect}
          />
        ))}
      </Suspense>

      <OrbitControls
        ref={orbitRef}
        maxPolarAngle={Math.PI * 0.46}
        minDistance={8}
        maxDistance={55}
      />
      <CameraController povDevice={povDevice} orbitRef={orbitRef} />
    </Canvas>
  );
}

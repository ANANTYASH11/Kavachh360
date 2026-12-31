"use client";

import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";

export function resolveModelKey(slug?: string | null, modelUrl?: string | null): string {
  const url = (modelUrl || "").trim();
  if (url.endsWith(".glb") || url.endsWith(".gltf")) return url;
  if (url.startsWith("procedural://")) return url.replace("procedural://", "");
  switch (slug) {
    case "4mp-ip-bullet-cctv":
      return "bullet-camera";
    case "4g-ptz-dome-camera":
      return "ptz-dome";
    case "solar-4g-camera-pole":
      return "solar-pole";
    case "site-wifi-4g-5g-router":
      return "4g-router";
    case "outdoor-wifi-ap":
      return "wifi-ap";
    case "perimeter-intrusion-alarm":
      return "pir-alarm";
    case "biometric-gate-access":
      return "access-control";
    case "remote-monitoring-maintenance":
      return "monitoring-console";
    case "anpr-gate-camera":
      return "anpr-camera";
    default:
      return "bullet-camera";
  }
}

function GlbModel({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene.clone(true)} scale={1.8} />;
}

/** 1. Bullet Camera: slim cylinder with sunshade and wall bracket */
function BulletCameraModel() {
  return (
    <group position={[0, 0.05, 0]}>
      {/* Wall mounting plate & L-arm */}
      <mesh position={[0, -0.15, -0.62]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.06, 20]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.15, -0.44]} castShadow>
        <boxGeometry args={[0.09, 0.09, 0.34]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.02, -0.28]} rotation={[0.25, 0, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.06, 0.28, 14]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.5} roughness={0.35} />
      </mesh>

      {/* Slim white cylindrical body */}
      <mesh position={[0, 0.14, 0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.175, 0.95, 28]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.28} metalness={0.08} />
      </mesh>
      {/* Top sunshade */}
      <mesh
        position={[0, 0.18, 0.42]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <cylinderGeometry
          args={[0.21, 0.205, 0.48, 24, 1, true, Math.PI * 0.52, Math.PI * 0.96]}
        />
        <meshStandardMaterial color="#FFFFFF" roughness={0.25} side={THREE.DoubleSide} />
      </mesh>
      {/* Dark bezel & glossy lens */}
      <mesh position={[0, 0.14, 0.52]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.06, 24]} />
        <meshStandardMaterial color="#0F172A" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.14, 0.53]} rotation={[Math.PI / 2, 0, 0]}>
        <sphereGeometry args={[0.12, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
        <meshStandardMaterial color="#050A12" metalness={0.9} roughness={0.05} />
      </mesh>
      <mesh position={[0.09, 0.06, 0.55]}>
        <sphereGeometry args={[0.022, 10, 10]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.6} />
      </mesh>
    </group>
  );
}

/** 2. PTZ Camera: hanging white dome head with large zoom lens that pans & tilts */
function PtzDomeModel() {
  const panRef = useRef<THREE.Group>(null);
  const tiltRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (panRef.current) panRef.current.rotation.y = Math.sin(t * 0.7) * 0.65;
    if (tiltRef.current) tiltRef.current.rotation.x = 0.28 + Math.sin(t * 1.1) * 0.18;
  });

  return (
    <group position={[0, -0.05, 0]}>
      {/* Wall/pole pendant J-bracket */}
      <mesh position={[0, 0.55, -0.38]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.06, 18]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.55, -0.18]} castShadow>
        <boxGeometry args={[0.1, 0.1, 0.42]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.4} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.44, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.11, 0.24, 18]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.4} roughness={0.35} />
      </mesh>

      {/* Hanging dome housing (pans) */}
      <group ref={panRef} position={[0, 0.12, 0]}>
        <mesh position={[0, 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.29, 0.31, 0.28, 28]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.28} />
        </mesh>
        <mesh position={[0, -0.02, 0]} castShadow>
          <sphereGeometry args={[0.31, 28, 18, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.25} />
        </mesh>
        {/* Dark smoked dome window + tilting large zoom lens */}
        <group ref={tiltRef} position={[0, -0.05, 0.05]}>
          <mesh position={[0, 0, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.14, 0.16, 0.28, 24]} />
            <meshStandardMaterial color="#0F172A" roughness={0.25} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
            <sphereGeometry args={[0.11, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
            <meshStandardMaterial color="#050A12" metalness={0.92} roughness={0.05} />
          </mesh>
          <mesh position={[0, 0, 0.29]}>
            <torusGeometry args={[0.12, 0.015, 10, 24]} />
            <meshStandardMaterial color="#E0A526" roughness={0.3} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** 3. Solar Camera Pole: tall pole with solar panel, battery box and camera */
function SolarPoleModel() {
  return (
    <group position={[0, -0.68, 0]}>
      {/* Base plate */}
      <mesh position={[0, 0.03, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.52, 0.06, 0.52]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Tall galvanized pole */}
      <mesh position={[0, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 1.68, 18]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Weatherproof battery box */}
      <mesh position={[0.12, 0.72, 0.02]} castShadow>
        <boxGeometry args={[0.26, 0.34, 0.2]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.45} metalness={0.15} />
      </mesh>
      <mesh position={[0.12, 0.78, 0.125]}>
        <boxGeometry args={[0.16, 0.04, 0.01]} />
        <meshStandardMaterial color="#E0A526" emissive="#E0A526" emissiveIntensity={0.6} />
      </mesh>
      {/* Camera on arm */}
      <group position={[0.16, 1.38, 0.08]} scale={0.42}>
        <BulletCameraModel />
      </group>
      {/* Angled solar panel */}
      <group position={[0, 1.7, 0]} rotation={[0.42, 0.2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.78, 0.04, 0.52]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.025, 0]}>
          <boxGeometry args={[0.72, 0.01, 0.46]} />
          <meshStandardMaterial color="#0F2A47" metalness={0.4} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

/** 4. 4G/5G Router: flat rugged box with two antennas and status lights */
function Router4GModel() {
  return (
    <group position={[0, -0.08, 0]}>
      {/* Flat rugged enclosure */}
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[0.82, 0.18, 0.58]} />
        <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.3} />
      </mesh>
      {/* Top cooling ribs */}
      {[-0.2, 0, 0.2].map((x) => (
        <mesh key={x} position={[x, 0.1, 0]}>
          <boxGeometry args={[0.06, 0.02, 0.46]} />
          <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.4} />
        </mesh>
      ))}
      {/* Dual cellular antennas */}
      {[-0.28, 0.28].map((x) => (
        <mesh key={x} position={[x, 0.42, -0.22]} castShadow>
          <cylinderGeometry args={[0.024, 0.032, 0.72, 14]} />
          <meshStandardMaterial color="#0F172A" roughness={0.4} />
        </mesh>
      ))}
      {/* Front status LEDs */}
      {[-0.24, -0.1, 0.04, 0.18].map((x, idx) => (
        <mesh key={x} position={[x, 0, 0.295]}>
          <sphereGeometry args={[0.022, 10, 10]} />
          <meshStandardMaterial
            color={idx < 3 ? "#22C55E" : "#E0A526"}
            emissive={idx < 3 ? "#22C55E" : "#E0A526"}
            emissiveIntensity={1.6}
          />
        </mesh>
      ))}
    </group>
  );
}

/** 5. Outdoor WiFi Access Point: panel/round outdoor unit on a pole clamp */
function WifiApModel() {
  return (
    <group position={[0, -0.05, 0]}>
      {/* Mounting pole segment */}
      <mesh position={[0, 0, -0.26]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 1.15, 18]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.65} roughness={0.35} />
      </mesh>
      {/* Pole clamp collar */}
      <mesh position={[0, 0.05, -0.26]} castShadow>
        <cylinderGeometry args={[0.085, 0.085, 0.18, 18]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.05, -0.12]}>
        <boxGeometry args={[0.12, 0.1, 0.22]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* Sleek white outdoor panel AP */}
      <mesh position={[0, 0.05, 0.06]} castShadow>
        <boxGeometry args={[0.52, 0.68, 0.14]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.28} metalness={0.06} />
      </mesh>
      {/* Navy/yellow accent band & status LED */}
      <mesh position={[0, -0.16, 0.132]}>
        <boxGeometry args={[0.38, 0.05, 0.01]} />
        <meshStandardMaterial color="#0F2A47" />
      </mesh>
      <mesh position={[0.16, 0.24, 0.135]}>
        <sphereGeometry args={[0.024, 10, 10]} />
        <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.6} />
      </mesh>
    </group>
  );
}

/** 6. Alarm: PIR sensor pair with siren and strobe */
function PirAlarmModel() {
  return (
    <group position={[0, -0.22, 0]}>
      {/* Pair of PIR sensor housings */}
      {[-0.38, 0.38].map((x) => (
        <group key={x} position={[x, 0.2, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.04, 0.5, 14]} />
            <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.12, 0]} castShadow>
            <boxGeometry args={[0.18, 0.34, 0.16]} />
            <meshStandardMaterial color="#F1F5F9" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.14, 0.085]}>
            <sphereGeometry args={[0.055, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshStandardMaterial color="#0F172A" roughness={0.2} />
          </mesh>
        </group>
      ))}
      {/* Central Siren + Strobe Beacon */}
      <group position={[0, 0.25, -0.1]}>
        <mesh position={[0, 0, 0]} castShadow>
          <boxGeometry args={[0.32, 0.28, 0.18]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.35} />
        </mesh>
        {/* Siren horn grill */}
        <mesh position={[0, -0.02, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.07, 0.08, 16]} />
          <meshStandardMaterial color="#0F172A" roughness={0.4} />
        </mesh>
        {/* Amber/Red Strobe */}
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.08, 0.1, 0.16, 18]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive="#F59E0B"
            emissiveIntensity={1.6}
            transparent
            opacity={0.9}
          />
        </mesh>
      </group>
    </group>
  );
}

/** 7. Access Control: fingerprint and RFID terminal with screen and keypad */
function AccessControlModel() {
  return (
    <group position={[0, 0, 0]}>
      {/* Rugged terminal body */}
      <mesh castShadow>
        <boxGeometry args={[0.48, 0.88, 0.16]} />
        <meshStandardMaterial color="#1E293B" roughness={0.4} metalness={0.25} />
      </mesh>
      {/* Colour display screen */}
      <mesh position={[0, 0.22, 0.084]}>
        <planeGeometry args={[0.36, 0.26]} />
        <meshStandardMaterial color="#0F2A47" emissive="#0284C7" emissiveIntensity={0.45} />
      </mesh>
      {/* Keypad buttons */}
      {[-0.1, 0, 0.1].map((x) =>
        [-0.02, -0.09, -0.16].map((y) => (
          <mesh key={`${x}-${y}`} position={[x, y, 0.085]}>
            <boxGeometry args={[0.065, 0.045, 0.015]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.35} />
          </mesh>
        ))
      )}
      {/* RFID reader zone & fingerprint optical scanner */}
      <mesh position={[-0.1, -0.31, 0.085]}>
        <boxGeometry args={[0.16, 0.16, 0.015]} />
        <meshStandardMaterial color="#E0A526" roughness={0.3} />
      </mesh>
      <mesh position={[0.11, -0.31, 0.085]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.065, 0.065, 0.02, 18]} />
        <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={1.1} />
      </mesh>
    </group>
  );
}

/** 8. ANPR Gate Camera: long-range LPR housing with IR illuminator ring */
function AnprCameraModel() {
  return (
    <group position={[0, 0.05, 0]}>
      <mesh position={[0, -0.12, -0.42]} castShadow>
        <boxGeometry args={[0.14, 0.24, 0.2]} />
        <meshStandardMaterial color="#64748B" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.1, 0.05]} castShadow>
        <boxGeometry args={[0.38, 0.34, 0.92]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.1, 0.52]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.06, 22]} />
        <meshStandardMaterial color="#050A12" metalness={0.9} roughness={0.05} />
      </mesh>
      <mesh position={[0, 0.1, 0.515]}>
        <torusGeometry args={[0.14, 0.02, 10, 24]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
}

/** 9. Remote Monitoring Console: dual-monitor telemetry desk unit */
function MonitoringConsoleModel() {
  return (
    <group position={[0, -0.18, 0]}>
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[0.92, 0.06, 0.45]} />
        <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.4} />
      </mesh>
      {[-0.24, 0.24].map((x) => (
        <group key={x} position={[x, 0.32, -0.08]} rotation={[0, x < 0 ? 0.16 : -0.16, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.32, 0.04]} />
            <meshStandardMaterial color="#0F172A" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.022]}>
            <planeGeometry args={[0.38, 0.27]} />
            <meshStandardMaterial color="#0F2A47" emissive="#10B981" emissiveIntensity={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function EquipmentModel3D({
  slug,
  modelUrl,
}: {
  slug?: string | null;
  modelUrl?: string | null;
}) {
  const key = resolveModelKey(slug, modelUrl);

  if (key.endsWith(".glb") || key.endsWith(".gltf")) {
    return <GlbModel url={key} />;
  }

  switch (key) {
    case "ptz-dome":
      return <PtzDomeModel />;
    case "solar-pole":
      return <SolarPoleModel />;
    case "4g-router":
      return <Router4GModel />;
    case "wifi-ap":
      return <WifiApModel />;
    case "pir-alarm":
      return <PirAlarmModel />;
    case "access-control":
      return <AccessControlModel />;
    case "anpr-camera":
      return <AnprCameraModel />;
    case "monitoring-console":
      return <MonitoringConsoleModel />;
    case "bullet-camera":
    default:
      return <BulletCameraModel />;
  }
}

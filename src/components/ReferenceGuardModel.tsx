"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import type { GuardEquipmentInfo } from "@/components/GuardModel";

export type GuardViewMode =
  | "front"
  | "side"
  | "face"
  | "hand-relaxed-front"
  | "hand-relaxed-side"
  | "hand-cam-front"
  | "hand-cam-side";

export interface HandPoseControls {
  wrist: [number, number, number];
  elbow: [number, number, number];
  handRot: [number, number, number];
  index: [number, number, number];
  middle: [number, number, number];
  ring: [number, number, number];
  pinky: [number, number, number];
  thumb: [number, number, number];
  thumbZ: number;
}

export interface GuardPoseOverrides {
  rightHand: HandPoseControls;
  leftHand: HandPoseControls;
  torchPos: [number, number, number];
  torchRot: [number, number, number];
  beamAngle: number;
  beamLength: number;
  beamOpacity: number;
  megaPos: [number, number, number];
  megaRot: [number, number, number];
  eyelidBlink: number;
  faceKey2: number;
  eyebrowY: number;
  eyebrowTilt: number;
  headPitch: number;
  headYaw: number;
}

export const DEFAULT_GUARD_POSE: GuardPoseOverrides = {
  rightHand: {
    wrist: [-1.65, 7.35, 1.45],
    elbow: [-2.05, 7.3, -0.15],
    handRot: [0.0, 0.35, 0.0],
    index: [0.92, 1.18, 0.95],
    middle: [0.95, 1.22, 0.98],
    ring: [0.95, 1.22, 0.98],
    pinky: [0.88, 1.15, 0.92],
    thumb: [0.48, 0.65, 0.52],
    thumbZ: -0.55,
  },
  leftHand: {
    wrist: [2.35, 5.85, 0.72],
    elbow: [2.95, 7.65, -0.1],
    handRot: [0.0, 0.0, 0.0],
    index: [0.95, 1.2, 0.95],
    middle: [0.98, 1.22, 0.98],
    ring: [0.98, 1.22, 0.98],
    pinky: [0.92, 1.15, 0.92],
    thumb: [0.45, 0.65, 0.5],
    thumbZ: -0.52,
  },
  torchPos: [-0.02, 0.96, 0.24],
  torchRot: [-0.65, 0.0, 0.15],
  beamAngle: 1.0,
  beamLength: 1.0,
  beamOpacity: 0.28,
  megaPos: [0.02, 0.96, 0.26],
  megaRot: [-1.35, -0.15, 0.0],
  eyelidBlink: 0,
  faceKey2: 0,
  eyebrowY: 0.22,
  eyebrowTilt: 0,
  headPitch: -0.16,
  headYaw: 0,
};

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

const HIDE_CLEAN_NAMES = new Set([
  "Cube002",
  "Cube007",
  "screenlight",
  "Keyboard",
  "Plane",
  "ground",
  "Plane002",
  "Plane003",
  "Plane004",
  "Plane009",
  "Plane014",
  "Plane015",
  "Plane016",
  "Plane017",
]);

const HIDE_MATERIAL_PREFIXES = [
  "screenlight",
  "ground material",
  "Material.024",
  "Material.025",
  "Material.026",
  "Material.027",
  "Material.028",
];

function drawShieldCameraLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  const s = size / 64;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(s, s);

  // Yellow shield with dark navy outline
  ctx.beginPath();
  ctx.moveTo(32, 4);
  ctx.lineTo(56, 12);
  ctx.lineTo(56, 31);
  ctx.quadraticCurveTo(56, 48, 32, 60);
  ctx.quadraticCurveTo(8, 48, 8, 31);
  ctx.lineTo(8, 12);
  ctx.closePath();
  ctx.fillStyle = "#E0A526";
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = "#050A12";
  ctx.stroke();

  // Mounting bracket
  ctx.fillStyle = "#0F2A47";
  ctx.fillRect(18, 35, 7, 6);
  ctx.beginPath();
  ctx.moveTo(22, 41);
  ctx.lineTo(27, 33);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = "#0F2A47";
  ctx.stroke();

  // White bullet camera body
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#0F2A47";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(20, 23, 22, 12, 2.5);
  ctx.fill();
  ctx.stroke();

  // Navy sunshade on top
  ctx.fillStyle = "#0F2A47";
  ctx.beginPath();
  ctx.moveTo(19, 22.5);
  ctx.lineTo(45, 22.5);
  ctx.lineTo(47, 25.5);
  ctx.lineTo(19, 25.5);
  ctx.closePath();
  ctx.fill();

  // Navy front lens
  ctx.beginPath();
  ctx.arc(43.5, 29, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = "#0F2A47";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#FFFFFF";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(44.5, 27.8, 1.6, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();

  ctx.restore();
}

function createBrandingTexture(
  bgHex: string,
  textHex: string,
  _shieldBg: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawShieldCameraLogo(ctx, 84, 96, 112);

  ctx.fillStyle = textHex;
  ctx.font = "800 44px system-ui, -apple-system, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText("KAVACHH360", 156, 96);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSideTextTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#F4F2ED";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#171A1F";
  ctx.font = "900 54px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KAVACHH360", 256, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createHelmetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#FAF9F6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawShieldCameraLogo(ctx, 84, 80, 118);

  ctx.fillStyle = "#111317";
  ctx.font = "900 72px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("KAVACHH360", 162, 82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSkinTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#C68652";
  ctx.fillRect(0, 0, 256, 256);

  // Subtle warm undertone & micro-variation for realistic-stylized skin
  const grad = ctx.createRadialGradient(128, 128, 20, 128, 128, 140);
  grad.addColorStop(0, "rgba(255, 198, 165, 0.14)");
  grad.addColorStop(1, "rgba(155, 92, 54, 0.10)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFabricBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#949494";
  for (let y = 0; y < 128; y += 4) {
    ctx.fillRect(0, y, 128, 1);
  }
  for (let x = 0; x < 128; x += 4) {
    ctx.fillRect(x, 0, 1, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function buildHardHatGroup(): THREE.Group {
  const group = new THREE.Group();
  const pts = [
    new THREE.Vector2(1.06, -0.11),
    new THREE.Vector2(1.44, -0.15),
    new THREE.Vector2(1.44, -0.07),
    new THREE.Vector2(1.16, 0.0),
    new THREE.Vector2(1.12, 0.36),
    new THREE.Vector2(0.85, 0.74),
    new THREE.Vector2(0.45, 0.92),
    new THREE.Vector2(0.0, 0.95),
  ];
  const domeGeo = new THREE.LatheGeometry(pts, 36);
  const hatMat = new THREE.MeshPhysicalMaterial({
    color: "#FFFFFF",
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    side: THREE.DoubleSide,
  });
  const dome = new THREE.Mesh(domeGeo, hatMat);
  dome.castShadow = true;
  group.add(dome);

  // Crown ridge & side vents
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 1.72), hatMat);
  ridge.position.set(0, 0.92, 0);
  group.add(ridge);

  // Dark navy inner suspension rim
  const rimBand = new THREE.Mesh(
    new THREE.TorusGeometry(1.08, 0.04, 10, 32),
    new THREE.MeshStandardMaterial({ color: "#162235", roughness: 0.7 })
  );
  rimBand.rotation.x = Math.PI / 2;
  rimBand.position.set(0, -0.06, 0);
  group.add(rimBand);

  const hatLabelGeo = new THREE.CylinderGeometry(
    1.12,
    1.17,
    0.44,
    24,
    1,
    true,
    -0.82,
    1.64
  );
  const hatTex = createHelmetTexture();
  const hatLabel = new THREE.Mesh(
    hatLabelGeo,
    new THREE.MeshStandardMaterial({
      map: hatTex,
      roughness: 0.35,
      transparent: true,
    })
  );
  hatLabel.position.set(0, 0.34, 0.02);
  group.add(hatLabel);

  return group;
}

function buildVestGroup(): THREE.Group {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-0.96, -1.32);
  shape.lineTo(0.96, -1.32);
  shape.lineTo(1.0, 1.05);
  shape.lineTo(0.55, 1.24);
  shape.lineTo(0.0, 0.28);
  shape.lineTo(-0.55, 1.24);
  shape.lineTo(-1.0, 1.05);
  shape.closePath();

  const vestGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.92,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 4,
  });
  vestGeo.center();

  const vestMat = new THREE.MeshPhysicalMaterial({
    color: "#E8560A",
    roughness: 0.56,
    metalness: 0.03,
    sheen: 0.2,
    sheenColor: new THREE.Color("#ffb085"),
  });
  const vest = new THREE.Mesh(vestGeo, vestMat);
  vest.castShadow = true;
  group.add(vest);

  // Dark navy center zipper & collar trim
  const trimMat = new THREE.MeshStandardMaterial({
    color: "#162235",
    roughness: 0.65,
    metalness: 0.1,
  });
  const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.56, 2.08), trimMat);
  zipper.position.set(0, -0.58, 0.02);
  group.add(zipper);

  // High-visibility silver reflective strips
  const stripMat = new THREE.MeshStandardMaterial({
    color: "#F1F5F9",
    roughness: 0.22,
    metalness: 0.55,
  });
  [-0.36, -0.8].forEach((y) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.16, 2.12), stripMat);
    strip.position.set(0, y, 0);
    group.add(strip);
  });

  // Chest branding patch
  const chestTex = createBrandingTexture("#162235", "#FFFFFF", "#162235");
  const chestPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(1.32, 0.4),
    new THREE.MeshStandardMaterial({ map: chestTex, roughness: 0.45 })
  );
  chestPatch.position.set(0, 0.08, 1.07);
  group.add(chestPatch);

  return group;
}

function buildDetailedBulletCamera(): {
  group: THREE.Group;
  ledMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const whiteMat = new THREE.MeshStandardMaterial({
    color: "#F5F4F0",
    roughness: 0.35,
    metalness: 0.06,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: "#141619",
    roughness: 0.35,
    metalness: 0.2,
  });
  const bracketMat = new THREE.MeshStandardMaterial({
    color: "#C8CCD2",
    roughness: 0.42,
    metalness: 0.45,
  });

  // Main white cylindrical bullet body
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.27, 1.38, 28), whiteMat);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  group.add(body);

  // Rear end cap
  const backCap = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.14, 24), darkMat);
  backCap.rotation.x = Math.PI / 2;
  backCap.position.set(0, 0, -0.74);
  group.add(backCap);

  // Side branding
  const sideTex = createSideTextTexture();
  const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.4 });
  const sideLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.18), sideMat);
  sideLeft.position.set(0.282, 0, -0.04);
  sideLeft.rotation.y = Math.PI / 2;
  group.add(sideLeft);

  const sideRight = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.18), sideMat);
  sideRight.position.set(-0.282, 0, -0.04);
  sideRight.rotation.y = -Math.PI / 2;
  group.add(sideRight);

  // Prominent top sunshade visor overhanging the front lens (on TOP)
  const hoodGeo = new THREE.CylinderGeometry(
    0.32,
    0.31,
    0.72,
    24,
    1,
    true,
    Math.PI * 0.52,
    Math.PI * 0.96
  );
  const hood = new THREE.Mesh(
    hoodGeo,
    new THREE.MeshStandardMaterial({
      color: "#FFFFFF",
      roughness: 0.35,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })
  );
  hood.rotation.set(Math.PI / 2, 0, 0);
  hood.position.set(0, 0.05, 0.58);
  hood.castShadow = true;
  group.add(hood);

  // Dark front bezel & recessed lens (no red ring)
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 24), darkMat);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, 0, 0.7);
  group.add(bezel);

  const glassLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45),
    new THREE.MeshStandardMaterial({
      color: "#090D14",
      roughness: 0.05,
      metalness: 0.9,
    })
  );
  glassLens.rotation.x = Math.PI / 2;
  glassLens.position.set(0, 0, 0.67);
  group.add(glassLens);

  // Tiny status LED
  const ledMat = new THREE.MeshStandardMaterial({
    color: "#EF4444",
    emissive: "#EF4444",
    emissiveIntensity: 2.0,
  });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), ledMat);
  led.position.set(0.14, -0.14, 0.74);
  group.add(led);

  // Mounting bracket underneath & behind the bullet body
  const mountNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.34, 14), bracketMat);
  mountNeck.position.set(0, -0.34, -0.32);
  mountNeck.rotation.x = 0.25;
  group.add(mountNeck);

  const mountArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.42), bracketMat);
  mountArm.position.set(0, -0.48, -0.52);
  group.add(mountArm);

  const mountPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 18), bracketMat);
  mountPlate.rotation.x = Math.PI / 2;
  mountPlate.position.set(0, -0.48, -0.74);
  group.add(mountPlate);

  return { group, ledMat };
}

function buildLargePoleRouter(): {
  group: THREE.Group;
  arcs: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.82, 0.52),
    new THREE.MeshStandardMaterial({ color: "#171A1F", roughness: 0.5, metalness: 0.18 })
  );
  body.castShadow = true;
  group.add(body);

  const statusBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.08, 0.04),
    new THREE.MeshStandardMaterial({ color: "#C2480A", emissive: "#C2480A", emissiveIntensity: 1.1 })
  );
  statusBar.position.set(0, -0.15, 0.27);
  group.add(statusBar);

  const antMat = new THREE.MeshStandardMaterial({ color: "#2C3035", roughness: 0.45 });
  [-0.36, 0.36].forEach((x) => {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.25, 12), antMat);
    ant.position.set(x, 0.96, -0.06);
    group.add(ant);
  });

  const arcs: THREE.Mesh[] = [];
  [0.55, 0.85, 1.15].forEach((radius) => {
    const arcGeo = new THREE.TorusGeometry(radius, 0.045, 10, 24, Math.PI * 0.65);
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0xc2480a,
      transparent: true,
      opacity: 0.85,
    });
    const arc = new THREE.Mesh(arcGeo, arcMat);
    arc.position.set(0, 1.35, 0);
    arc.rotation.z = Math.PI * 0.175;
    group.add(arc);
    arcs.push(arc);
  });

  return { group, arcs };
}

function createRecDemoBadge(): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "rgba(5, 10, 18, 0.88)";
  ctx.beginPath();
  ctx.roundRect(4, 6, 248, 52, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(239, 68, 68, 0.85)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(32, 32, 10, 0, Math.PI * 2);
  ctx.fillStyle = "#EF4444";
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 28px system-ui, -apple-system, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText("REC (demo)", 52, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.6, 1);
  return sprite;
}

function createBeamGradientTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, "rgba(255, 224, 130, 1.0)");
  grad.addColorStop(0.35, "rgba(255, 213, 107, 0.55)");
  grad.addColorStop(1.0, "rgba(255, 213, 107, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSecurityTorch(): {
  group: THREE.Group;
  beamMesh: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  lensMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const charcoalMat = new THREE.MeshStandardMaterial({
    color: "#1B1E23",
    roughness: 0.65,
    metalness: 0.18,
  });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: "#E0A526",
    roughness: 0.32,
    metalness: 0.25,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: "#FFF4CC",
    emissive: "#E0A526",
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });

  // Handle / body centered at origin inside the palm (along local Y)
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.135, 1.35, 20),
    charcoalMat
  );
  body.position.set(0, 0, 0);
  body.castShadow = true;
  group.add(body);

  // Tail cap
  const tailCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.12, 0.14, 18),
    charcoalMat
  );
  tailCap.position.set(0, -0.72, 0);
  group.add(tailCap);

  // Flared torch head at +Y
  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.15, 0.42, 22),
    charcoalMat
  );
  head.position.set(0, 0.86, 0);
  head.castShadow = true;
  group.add(head);

  // Yellow ring around torch head
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.248, 0.248, 0.09, 22),
    yellowMat
  );
  ring.position.set(0, 0.96, 0);
  group.add(ring);

  // Warm glowing lens at tip (+Y)
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.21, 20), lensMat);
  lens.rotation.x = -Math.PI / 2;
  lens.position.set(0, 1.075, 0);
  group.add(lens);

  // Soft warm light beam extending out from +Y lens, fading smoothly to 0 at the ground
  const beamGeo = new THREE.ConeGeometry(1.45, 4.6, 24, 1, true);
  // Tip at y=0, base at y=+4.6
  beamGeo.rotateX(Math.PI);
  beamGeo.translate(0, 2.3, 0);
  const beamMat = new THREE.MeshBasicMaterial({
    color: "#FFD56B",
    map: createBeamGradientTexture(),
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(0, 1.07, 0);
  group.add(beam);

  return { group, beamMesh: beam, beamMat, lensMat };
}

function buildLoudspeaker(): THREE.Group {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: "#162235",
    roughness: 0.45,
    metalness: 0.2,
  });
  const hornMat = new THREE.MeshStandardMaterial({
    color: "#F5F4F0",
    roughness: 0.35,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: "#E0A526",
    roughness: 0.35,
    metalness: 0.15,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: "#0B0F17",
    roughness: 0.6,
  });

  // Cylindrical handle gripped like a briefcase handle
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.125, 1.05, 20), bodyMat);
  handle.castShadow = true;
  group.add(handle);

  const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.12), yellowMat);
  trigger.position.set(0, 0.25, 0.18);
  group.add(trigger);

  const rearBody = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.85, 22), bodyMat);
  rearBody.rotation.x = Math.PI / 2;
  rearBody.position.set(0, 0.72, -0.08);
  rearBody.castShadow = true;
  group.add(rearBody);

  const micCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 20), yellowMat);
  micCap.rotation.x = Math.PI / 2;
  micCap.position.set(0, 0.72, -0.54);
  group.add(micCap);

  const horn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.38, 1.35, 28, 1, true),
    hornMat
  );
  horn.rotation.x = Math.PI / 2;
  horn.position.set(0, 0.72, 1.0);
  horn.castShadow = true;
  group.add(horn);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.055, 12, 28), yellowMat);
  rim.position.set(0, 0.72, 1.67);
  group.add(rim);

  const innerPlug = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 20), darkMat);
  innerPlug.rotation.x = Math.PI / 2;
  innerPlug.position.set(0, 0.72, 0.72);
  group.add(innerPlug);

  return group;
}

function buildSolarPoleGroup(): {
  group: THREE.Group;
  poleCamGroup: THREE.Group;
  poleLedMat: THREE.MeshStandardMaterial;
  recBadge: THREE.Sprite;
  coverageBeam: THREE.Mesh;
  routerMesh: THREE.Group;
  signalArcs: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.22, 2.4),
    new THREE.MeshStandardMaterial({ color: "#3A3F45", roughness: 0.6, metalness: 0.45 })
  );
  base.position.set(0, 0.11, 0);
  base.receiveShadow = true;
  group.add(base);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.23, 15.6, 20),
    new THREE.MeshStandardMaterial({ color: "#9BA1A6", roughness: 0.4, metalness: 0.65 })
  );
  pole.position.set(0, 7.8, 0);
  pole.castShadow = true;
  group.add(pole);

  const clampMat = new THREE.MeshStandardMaterial({
    color: "#3A3F45",
    roughness: 0.48,
    metalness: 0.6,
  });

  // Visible router mounting bracket + clamp collar
  const routerCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.28, 18), clampMat);
  routerCollar.position.set(0, 9.65, 0);
  group.add(routerCollar);

  const routerBracketArm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.16), clampMat);
  routerBracketArm.position.set(-0.35, 9.65, 0.12);
  group.add(routerBracketArm);

  const { group: routerMesh, arcs: signalArcs } = buildLargePoleRouter();
  routerMesh.position.set(-0.78, 9.65, 0.26);
  group.add(routerMesh);

  // Pole camera angled three-quarters with visible bracket (~1.5x larger)
  const { group: poleCam, ledMat: poleLedMat } = buildDetailedBulletCamera();
  poleCam.position.set(0.85, 13.0, 0.72);
  poleCam.scale.setScalar(1.83);
  poleCam.rotation.set(0.16, 0.58, 0);
  group.add(poleCam);

  // Soft coverage beam from pole camera lens (shown when Night Vision is ON)
  const beamGeo = new THREE.ConeGeometry(2.8, 7.6, 28, 1, true);
  // Point cone tip (+Y) toward lens (-Z in camera space) and open outward along +Z
  beamGeo.translate(0, -3.8, 0);
  beamGeo.rotateX(-Math.PI / 2);
  const coverageBeam = new THREE.Mesh(
    beamGeo,
    new THREE.MeshBasicMaterial({
      color: "#86efac",
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
  );
  coverageBeam.position.set(0, 0, 0.72);
  coverageBeam.visible = false;
  poleCam.add(coverageBeam);

  // Red "REC (demo)" badge above pole camera (shown when Night Vision is ON)
  const recBadge = createRecDemoBadge();
  recBadge.position.set(0.85, 14.35, 0.85);
  recBadge.visible = false;
  group.add(recBadge);

  const solarFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.15, 2.4),
    new THREE.MeshStandardMaterial({ color: "#1B2E4B", roughness: 0.3, metalness: 0.4 })
  );
  solarFrame.position.set(0, 15.8, 0);
  solarFrame.rotation.set(0.38, 0.15, 0);
  group.add(solarFrame);

  return { group, poleCamGroup: poleCam, poleLedMat, recBadge, coverageBeam, routerMesh, signalArcs };
}

// Pre-allocated scratch objects for zero per-frame allocations
const _rootPos = new THREE.Vector3();
const _midPos = new THREE.Vector3();
const _endPos = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _poleDir = new THREE.Vector3();
const _bendAxis = new THREE.Vector3();
const _desiredUpperDir = new THREE.Vector3();
const _desiredMidPos = new THREE.Vector3();
const _parentQuat = new THREE.Quaternion();
const _curUpperDir = new THREE.Vector3();
const _deltaUpperWorld = new THREE.Quaternion();
const _upperWorldQuat = new THREE.Quaternion();
const _curLowerDir = new THREE.Vector3();
const _desiredLowerDir = new THREE.Vector3();
const _lowerParentQuat = new THREE.Quaternion();
const _deltaLowerWorld = new THREE.Quaternion();
const _lowerWorldQuat = new THREE.Quaternion();

function solveTwoBoneIK(
  upperBone: THREE.Object3D,
  lowerBone: THREE.Object3D,
  endBone: THREE.Object3D,
  worldTarget: THREE.Vector3,
  worldPole: THREE.Vector3
) {
  upperBone.updateWorldMatrix(true, true);
  upperBone.getWorldPosition(_rootPos);
  lowerBone.getWorldPosition(_midPos);
  endBone.getWorldPosition(_endPos);

  const l1 = _rootPos.distanceTo(_midPos);
  const l2 = _midPos.distanceTo(_endPos);
  if (l1 < 0.001 || l2 < 0.001) return;

  _toTarget.copy(worldTarget).sub(_rootPos);
  const dist = THREE.MathUtils.clamp(_toTarget.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.02);
  _toTarget.normalize();

  const cosA = THREE.MathUtils.clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const angleA = Math.acos(cosA);

  _poleDir.copy(worldPole).sub(_rootPos);
  _bendAxis.crossVectors(_toTarget, _poleDir);
  if (_bendAxis.lengthSq() < 1e-6) _bendAxis.set(0, 0, 1);
  _bendAxis.normalize();

  _desiredUpperDir.copy(_toTarget).applyAxisAngle(_bendAxis, angleA).normalize();
  _desiredMidPos.copy(_rootPos).addScaledVector(_desiredUpperDir, l1);

  upperBone.parent?.getWorldQuaternion(_parentQuat);
  _curUpperDir.copy(_midPos).sub(_rootPos).normalize();
  _deltaUpperWorld.setFromUnitVectors(_curUpperDir, _desiredUpperDir);
  upperBone.getWorldQuaternion(_upperWorldQuat);
  _upperWorldQuat.premultiply(_deltaUpperWorld);
  upperBone.quaternion.copy(_parentQuat.invert().multiply(_upperWorldQuat));

  upperBone.updateWorldMatrix(true, true);
  lowerBone.getWorldPosition(_midPos);
  endBone.getWorldPosition(_endPos);
  _curLowerDir.copy(_endPos).sub(_midPos).normalize();
  _desiredLowerDir.copy(worldTarget).sub(_desiredMidPos).normalize();

  lowerBone.parent?.getWorldQuaternion(_lowerParentQuat);
  _deltaLowerWorld.setFromUnitVectors(_curLowerDir, _desiredLowerDir);
  lowerBone.getWorldQuaternion(_lowerWorldQuat);
  _lowerWorldQuat.premultiply(_deltaLowerWorld);
  lowerBone.quaternion.copy(_lowerParentQuat.invert().multiply(_lowerWorldQuat));
}

function applyHandPose(
  character: THREE.Object3D,
  side: "L" | "R",
  ctrl: HandPoseControls
) {
  const fingers: Array<["f_index" | "f_middle" | "f_ring" | "f_pinky", [number, number, number]]> = [
    ["f_index", ctrl.index],
    ["f_middle", ctrl.middle],
    ["f_ring", ctrl.ring],
    ["f_pinky", ctrl.pinky],
  ];
  const fingerSpreadZ: Record<string, number> = {
    f_index: 0.06,
    f_middle: 0.02,
    f_ring: -0.02,
    f_pinky: -0.06,
  };
  const joints = ["01", "02", "03"];

  fingers.forEach(([finger, angles]) => {
    joints.forEach((j, idx) => {
      const bone =
        character.getObjectByName(`${finger}${j}${side}`) ||
        character.getObjectByName(`${finger}.${j}.${side}`);
      if (bone) {
        bone.rotation.x = angles[idx];
        bone.rotation.y = 0;
        bone.rotation.z = idx === 0 ? (side === "L" ? 1 : -1) * fingerSpreadZ[finger] : 0;
      }
    });
  });

  const thumbRatios = [1.0, 0.8, 0.6];
  joints.forEach((j, idx) => {
    const tBone =
      character.getObjectByName(`thumb${j}${side}`) ||
      character.getObjectByName(`thumb.${j}.${side}`);
    if (tBone) {
      tBone.rotation.x = ctrl.thumb[idx];
      tBone.rotation.y = 0;
      tBone.rotation.z = ctrl.thumbZ * thumbRatios[idx];
    }
  });
}

function poseHandGrip(character: THREE.Object3D, side: "L" | "R") {
  applyHandPose(
    character,
    side,
    side === "R" ? DEFAULT_GUARD_POSE.rightHand : DEFAULT_GUARD_POSE.leftHand
  );
}

export default function ReferenceGuardModel({
  equipment,
  viewMode = "front",
  nightVision = false,
  poseOverrides,
  onLoadError,
}: {
  equipment: GuardEquipmentInfo;
  viewMode?: GuardViewMode;
  nightVision?: boolean;
  poseOverrides?: GuardPoseOverrides;
  onLoadError?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState<"camera" | "router" | null>(null);
  const nightVisionRef = useRef(nightVision);
  nightVisionRef.current = nightVision;
  const poseOverridesRef = useRef<GuardPoseOverrides | undefined>(poseOverrides);
  poseOverridesRef.current = poseOverrides;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let disposed = false;
    let isVisible = true;

    const rect = el.getBoundingClientRect();
    const width = rect.width || 560;
    const height = rect.height || 440;

    const scene = new THREE.Scene();
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    // Cap pixel ratio to 1.25 and skip heavy 2048x2048 shadow map pass for fast 60fps rendering
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.shadowMap.enabled = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.innerHTML = "";
    el.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = "pan-y";

    const camera = new THREE.PerspectiveCamera(22, width / height, 0.1, 200);
    if (viewMode === "face") {
      camera.position.set(0.75, 13.2, 8.8);
      camera.lookAt(0.75, 13.1, 0.4);
    } else if (viewMode === "hand-relaxed-front") {
      camera.position.set(-1.65, 7.35, 7.2);
      camera.lookAt(-1.65, 7.15, 1.45);
    } else if (viewMode === "hand-relaxed-side") {
      camera.position.set(-7.2, 7.35, 1.45);
      camera.lookAt(-1.65, 7.15, 1.45);
    } else if (viewMode === "hand-cam-front") {
      camera.position.set(2.35, 5.9, 7.2);
      camera.lookAt(2.35, 5.75, 0.72);
    } else if (viewMode === "hand-cam-side") {
      camera.position.set(8.4, 5.9, 0.72);
      camera.lookAt(2.35, 5.75, 0.72);
    } else {
      camera.position.set(-0.25, 8.1, 48);
      camera.lookAt(-0.25, 7.9, 0);
    }

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.95);
    keyLight.position.set(-4, 13, 10);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 0.75);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xffc400, 1.45);
    rimLight.position.set(8, 10, -7);
    scene.add(rimLight);

    // Warm upward light from below matching the #guard yellow glow
    const warmUnderLight = new THREE.PointLight(0xffc400, 20, 30, 1.55);
    warmUnderLight.position.set(0, 1.2, 4.5);
    scene.add(warmUnderLight);

    const fillLight = new THREE.AmbientLight(0xe2e8f0, 0.65);
    scene.add(fillLight);

    const rootGroup = new THREE.Group();
    const initialYaw = viewMode === "side" ? Math.PI * 0.42 : 0;
    rootGroup.rotation.y = initialYaw;
    scene.add(rootGroup);

    // One soft contact shadow disc
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(4.5, 32),
      new THREE.MeshBasicMaterial({ color: 0x171a1f, transparent: true, opacity: 0.13 })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.02;
    rootGroup.add(shadowDisc);

    // Pole placed further to screen left with a clear gap from the guard
    const {
      group: solarPole,
      poleCamGroup,
      poleLedMat,
      recBadge,
      coverageBeam,
      routerMesh,
      signalArcs,
    } = buildSolarPoleGroup();
    solarPole.position.set(-3.95, 0, -1.45);
    rootGroup.add(solarPole);

    const loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("/draco/");
    loader.setDRACOLoader(dracoLoader);

    let headBone: THREE.Object3D | null = null;
    let neckBone: THREE.Object3D | null = null;
    let spineBone: THREE.Object3D | null = null;
    let upperArmL: THREE.Object3D | null = null;
    let forearmL: THREE.Object3D | null = null;
    let handL: THREE.Object3D | null = null;
    let upperArmR: THREE.Object3D | null = null;
    let forearmR: THREE.Object3D | null = null;
    let handR: THREE.Object3D | null = null;
    const handRBaseRot = new THREE.Euler();
    const handLBaseRot = new THREE.Euler();
    let characterRoot: THREE.Object3D | null = null;
    let faceMesh: THREE.Mesh | null = null;
    let eyebrowLBone: THREE.Object3D | null = null;
    let eyebrowRBone: THREE.Object3D | null = null;
    let eyebrowBaseY = 1.62;
    let torchGroup: THREE.Group | null = null;
    let torchBeamMesh: THREE.Mesh | null = null;
    let torchBeamMat: THREE.MeshBasicMaterial | null = null;
    let torchLensMat: THREE.MeshStandardMaterial | null = null;
    let megaphoneGroup: THREE.Group | null = null;

    const skinMat = new THREE.MeshPhysicalMaterial({
      map: createSkinTexture(),
      roughness: 0.56,
      metalness: 0.02,
      clearcoat: 0.08,
      clearcoatRoughness: 0.75,
      sheen: 0.25,
      sheenColor: new THREE.Color("#ffb899"),
    });
    const fabricBump = createFabricBumpTexture();
    const charcoalMat = new THREE.MeshStandardMaterial({
      color: "#162235",
      roughness: 0.84,
      metalness: 0.04,
      bumpMap: fabricBump,
      bumpScale: 0.015,
    });
    const bootMat = new THREE.MeshPhysicalMaterial({
      color: "#111317",
      roughness: 0.45,
      metalness: 0.15,
      clearcoat: 0.2,
      clearcoatRoughness: 0.4,
    });

    // Pre-allocated IK targets & hints: screen-left hand holds torch low, angled forward & away
    const relaxedTargetWorld = new THREE.Vector3();
    const relaxedHintWorld = new THREE.Vector3();
    const relaxedWristLocal = new THREE.Vector3(-1.45, 6.05, 0.92);
    const relaxedElbowLocal = new THREE.Vector3(-2.15, 7.8, -0.15);

    const relaxedTargetWorldL = new THREE.Vector3();
    const relaxedHintWorldL = new THREE.Vector3();
    const relaxedWristLocalL = new THREE.Vector3(2.35, 7.55, 1.55);
    const relaxedElbowLocalL = new THREE.Vector3(3.05, 7.15, 0.05);

    loader.load(
      "/models/character.glb",
      (gltf) => {
        if (disposed) return;
        const character = gltf.scene;

        character.traverse((child: any) => {
          const clean = (child.name || "").replace(/\./g, "");
          if (child.isMesh) {
            const matName: string = child.material?.name || "";
            if (
              HIDE_CLEAN_NAMES.has(clean) ||
              clean.startsWith("KEYS") ||
              HIDE_MATERIAL_PREFIXES.some((p) => matName.startsWith(p))
            ) {
              child.visible = false;
              return;
            }
            child.castShadow = true;
            child.receiveShadow = true;
            child.frustumCulled = false;

            if (clean === "BODYSHIRT" || clean === "Pant") {
              child.material = charcoalMat;
            } else if (clean === "Shoe" || clean === "Sole") {
              child.material = bootMat;
            } else if (
              clean === "Ear001" ||
              clean === "Hand" ||
              clean === "Neck" ||
              clean === "Plane007"
            ) {
              child.material = skinMat;
              if (clean === "Plane007" && Array.isArray(child.morphTargetInfluences)) {
                faceMesh = child;
                child.morphTargetInfluences.fill(0);
              }
            }
          }
        });

        const box = new THREE.Box3().setFromObject(character);
        if (Number.isFinite(box.min.y)) {
          character.position.y -= box.min.y;
        }
        character.position.x = 0.75;
        character.rotation.y = 0;
        characterRoot = character;
        rootGroup.add(character);

        const getBone = (a: string, b: string) =>
          character.getObjectByName(a) || character.getObjectByName(b) || null;

        headBone = getBone("spine006", "spine.006");
        neckBone = getBone("spine005", "spine.005");
        spineBone = getBone("spine003", "spine.003");
        const spine001 = getBone("spine001", "spine.001");
        const thighL = getBone("thighL", "thigh.L");
        const thighR = getBone("thighR", "thigh.R");
        const shinL = getBone("shinL", "shin.L");
        const shinR = getBone("shinR", "shin.R");
        const shoulderL = getBone("shoulderL", "shoulder.L");
        const shoulderR = getBone("shoulderR", "shoulder.R");

        upperArmL = getBone("upper_armL", "upper_arm.L");
        forearmL = getBone("forearmL", "forearm.L");
        handL = getBone("handL", "hand.L");
        upperArmR = getBone("upper_armR", "upper_arm.R");
        forearmR = getBone("forearmR", "forearm.R");
        handR = getBone("handR", "hand.R");
        if (handR) handRBaseRot.copy(handR.rotation);
        if (handL) handLBaseRot.copy(handL.rotation);

        if (thighL) thighL.rotation.x += 0.04;
        if (thighR) thighR.rotation.x -= 0.07;
        if (shinR) shinR.rotation.x += 0.09;
        if (shinL) shinL.rotation.x -= 0.02;
        if (spine001) spine001.rotation.z = 0;
        if (shoulderL) shoulderL.rotation.z -= 0.08;
        if (shoulderR) shoulderR.rotation.z += 0.08;
        if (headBone) headBone.rotation.z = 0;

        if (headBone) {
          const hat = buildHardHatGroup();
          hat.position.set(0, 2.02, 0.02);
          hat.scale.setScalar(1.38);
          headBone.add(hat);
        }

        // Raise and level eyebrows so eyes are fully open
        eyebrowLBone = getBone("eyebrow_L", "eyebrow.L");
        eyebrowRBone = getBone("eyebrow_R", "eyebrow.R");
        if (eyebrowLBone) {
          eyebrowBaseY = eyebrowLBone.position.y;
          eyebrowLBone.position.y = eyebrowBaseY + 0.22;
          eyebrowLBone.rotation.set(0, 0, 0);
        }
        if (eyebrowRBone) {
          eyebrowRBone.position.y = eyebrowBaseY + 0.22;
          eyebrowRBone.rotation.set(0, 0, 0);
        }

        if (spineBone) {
          const vest = buildVestGroup();
          vest.position.set(0, -0.15, 0.03);
          vest.scale.set(1.08, 1.24, 1.04);
          spineBone.add(vest);
        }

        // Pose each finger bone separately on both hands (consistent grip, no whole-hand rotation)
        poseHandGrip(character, "R");
        poseHandGrip(character, "L");

        if (handR) {
          const torch = buildSecurityTorch();
          torchGroup = torch.group;
          torchBeamMesh = torch.beamMesh;
          torchBeamMat = torch.beamMat;
          torchLensMat = torch.lensMat;
          torch.group.position.set(...DEFAULT_GUARD_POSE.torchPos);
          // Point +Y torch head forward and downward onto the ground, slightly away from body
          torch.group.rotation.set(...DEFAULT_GUARD_POSE.torchRot);
          handR.add(torch.group);
        }

        if (handL) {
          const megaphone = buildLoudspeaker();
          megaphoneGroup = megaphone;
          megaphone.position.set(...DEFAULT_GUARD_POSE.megaPos);
          megaphone.rotation.set(...DEFAULT_GUARD_POSE.megaRot);
          handL.add(megaphone);
        }

        dracoLoader.dispose();
      },
      undefined,
      () => {
        dracoLoader.dispose();
        onLoadError?.();
      }
    );

    let mouseX = 0;
    let mouseY = 0;
    let curYaw = initialYaw;
    let dragging = false;
    let lastClientX = 0;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const onPointerMove = (e: PointerEvent) => {
      mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      mouseY = -(e.clientY / window.innerHeight) * 2 + 1;

      if (dragging) {
        const dx = e.clientX - lastClientX;
        lastClientX = e.clientX;
        curYaw = THREE.MathUtils.clamp(curYaw + dx * 0.008, -Math.PI * 0.45, Math.PI * 0.45);
      }

      const r = renderer.domElement.getBoundingClientRect();
      if (
        e.clientX >= r.left &&
        e.clientX <= r.right &&
        e.clientY >= r.top &&
        e.clientY <= r.bottom
      ) {
        pointerNdc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.intersectObject(poleCamGroup, true).length > 0) {
          setHovered("camera");
        } else if (raycaster.intersectObject(routerMesh, true).length > 0) {
          setHovered("router");
        } else {
          setHovered(null);
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastClientX = e.clientX;
    };
    const onPointerUp = () => {
      dragging = false;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      if (!el || disposed) return;
      const r = el.getBoundingClientRect();
      if (r.width && r.height) {
        camera.aspect = r.width / r.height;
        camera.updateProjectionMatrix();
        renderer.setSize(r.width, r.height);
      }
    };
    window.addEventListener("resize", onResize);

    // Pause rendering when hero is off-screen
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(el);

    let lastTime = performance.now();
    let elapsed = 0;
    let rafId = 0;

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      if (!isVisible) {
        lastTime = performance.now();
        return;
      }

      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      elapsed += delta;

      if (spineBone) {
        const b = Math.sin(elapsed * 1.9);
        spineBone.scale.set(1 + b * 0.012, 1 + b * 0.008, 1 + b * 0.016);
      }

      const po = poseOverridesRef.current;

      if (headBone) {
        if (po) {
          headBone.rotation.y = po.headYaw;
          headBone.rotation.x = po.headPitch;
        } else {
          headBone.rotation.y = THREE.MathUtils.lerp(
            headBone.rotation.y,
            THREE.MathUtils.clamp(mouseX * 0.12, -0.14, 0.14),
            0.08
          );
          headBone.rotation.x = THREE.MathUtils.lerp(
            headBone.rotation.x,
            -0.16 + THREE.MathUtils.clamp(-mouseY * 0.05, -0.06, 0.06),
            0.08
          );
        }
      }
      if (neckBone && !po) {
        neckBone.rotation.y = THREE.MathUtils.lerp(neckBone.rotation.y, mouseX * 0.08, 0.08);
      }

      if (po) {
        if (eyebrowLBone) {
          eyebrowLBone.position.y = eyebrowBaseY + po.eyebrowY;
          eyebrowLBone.rotation.set(0, 0, po.eyebrowTilt);
        }
        if (eyebrowRBone) {
          eyebrowRBone.position.y = eyebrowBaseY + po.eyebrowY;
          eyebrowRBone.rotation.set(0, 0, -po.eyebrowTilt);
        }
        if (faceMesh && Array.isArray(faceMesh.morphTargetInfluences)) {
          faceMesh.morphTargetInfluences[0] = po.faceKey2;
          faceMesh.morphTargetInfluences[1] = po.eyelidBlink;
          faceMesh.morphTargetInfluences[2] = po.eyelidBlink;
        }
        if (characterRoot) {
          applyHandPose(characterRoot, "R", po.rightHand);
          applyHandPose(characterRoot, "L", po.leftHand);
        }
        relaxedWristLocal.set(...po.rightHand.wrist);
        relaxedElbowLocal.set(...po.rightHand.elbow);
        relaxedWristLocalL.set(...po.leftHand.wrist);
        relaxedElbowLocalL.set(...po.leftHand.elbow);
      }

      rootGroup.rotation.y = THREE.MathUtils.lerp(rootGroup.rotation.y, curYaw, 0.12);
      rootGroup.updateWorldMatrix(true, true);

      // Right arm (torch, held like Nextern's magnifier)
      if (upperArmR && forearmR && handR) {
        relaxedTargetWorld.copy(relaxedWristLocal).applyMatrix4(rootGroup.matrixWorld);
        relaxedHintWorld.copy(relaxedElbowLocal).applyMatrix4(rootGroup.matrixWorld);
        solveTwoBoneIK(upperArmR, forearmR, handR, relaxedTargetWorld, relaxedHintWorld);
        const hr = po ? po.rightHand.handRot : DEFAULT_GUARD_POSE.rightHand.handRot;
        handR.rotation.set(
          handRBaseRot.x + hr[0],
          handRBaseRot.y + hr[1],
          handRBaseRot.z + hr[2]
        );
      }

      // Left arm (megaphone, held like Nextern's briefcase)
      if (upperArmL && forearmL && handL) {
        relaxedTargetWorldL.copy(relaxedWristLocalL).applyMatrix4(rootGroup.matrixWorld);
        relaxedHintWorldL.copy(relaxedElbowLocalL).applyMatrix4(rootGroup.matrixWorld);
        solveTwoBoneIK(upperArmL, forearmL, handL, relaxedTargetWorldL, relaxedHintWorldL);
        const hl = po ? po.leftHand.handRot : DEFAULT_GUARD_POSE.leftHand.handRot;
        handL.rotation.set(
          handLBaseRot.x + hl[0],
          handLBaseRot.y + hl[1],
          handLBaseRot.z + hl[2]
        );
      }

      if (po && torchGroup) {
        torchGroup.position.set(...po.torchPos);
        torchGroup.rotation.set(...po.torchRot);
      }
      if (po && torchBeamMesh) {
        torchBeamMesh.scale.set(po.beamAngle, po.beamLength, po.beamAngle);
      }
      if (po && megaphoneGroup) {
        megaphoneGroup.position.set(...po.megaPos);
        megaphoneGroup.rotation.set(...po.megaRot);
      }

      const nvOn = nightVisionRef.current;
      recBadge.visible = nvOn;
      coverageBeam.visible = nvOn;
      const pulse = Math.sin(elapsed * 5.0) > 0 ? (nvOn ? 4.2 : 2.6) : 0.18;
      poleLedMat.emissiveIntensity = pulse;

      // Fade torch beam when Night Vision is ON
      if (torchBeamMat) {
        const baseOpacity = po ? po.beamOpacity : DEFAULT_GUARD_POSE.beamOpacity;
        const targetOpacity = nvOn ? 0.02 : baseOpacity;
        torchBeamMat.opacity = THREE.MathUtils.lerp(torchBeamMat.opacity, targetOpacity, 0.12);
      }
      if (torchLensMat) {
        const targetGlow = nvOn ? 0.35 : 1.8;
        torchLensMat.emissiveIntensity = THREE.MathUtils.lerp(
          torchLensMat.emissiveIntensity,
          targetGlow,
          0.12
        );
      }

      for (let i = 0; i < signalArcs.length; i++) {
        const mat = signalArcs[i].material as THREE.MeshBasicMaterial;
        const wave = (Math.sin(elapsed * 3.4 - i * 0.9) + 1) * 0.5;
        mat.opacity = 0.2 + wave * 0.75;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
    };
  }, [viewMode, onLoadError]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      {hovered && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 border border-[#E5E7EB] bg-white px-3 py-2 text-xs shadow-md whitespace-nowrap">
          <p className="font-bold text-[#171A1F]">
            {hovered === "camera" ? equipment.cameraName : equipment.routerName}
          </p>
          <p className="font-semibold text-[#C2480A]">
            From {formatInr(hovered === "camera" ? equipment.cameraRent : equipment.routerRent)}/mo
          </p>
        </div>
      )}
    </div>
  );
}

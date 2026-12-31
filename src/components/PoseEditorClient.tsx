"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { folder, Leva, useControls } from "leva";
import {
  DEFAULT_GUARD_POSE,
  type GuardPoseOverrides,
  type GuardViewMode,
} from "@/components/ReferenceGuardModel";

const ReferenceGuardModel = dynamic(
  () => import("@/components/ReferenceGuardModel"),
  { ssr: false }
);

const CAMERA_VIEWS: Array<{ id: GuardViewMode; label: string }> = [
  { id: "front", label: "Full Guard" },
  { id: "face", label: "Face Close-up" },
  { id: "hand-relaxed-front", label: "Torch Hand (Front)" },
  { id: "hand-relaxed-side", label: "Torch Hand (Side)" },
  { id: "hand-cam-front", label: "Megaphone Hand (Front)" },
  { id: "hand-cam-side", label: "Megaphone Hand (Side)" },
];

export function PoseEditorClient() {
  const [viewMode, setViewMode] = useState<GuardViewMode>("front");
  const [nightVision, setNightVision] = useState(false);
  const [copied, setCopied] = useState(false);

  const d = DEFAULT_GUARD_POSE;

  const face = useControls("Face", {
    eyelidBlink: { value: d.eyelidBlink, min: 0, max: 1, step: 0.01 },
    faceKey2: { value: d.faceKey2, min: 0, max: 1, step: 0.01 },
    eyebrowY: { value: d.eyebrowY, min: -0.3, max: 0.6, step: 0.01 },
    eyebrowTilt: { value: d.eyebrowTilt, min: -0.5, max: 0.5, step: 0.01 },
    headPitch: { value: d.headPitch, min: -0.4, max: 0.4, step: 0.01 },
    headYaw: { value: d.headYaw, min: -0.6, max: 0.6, step: 0.01 },
  });

  const torchBeam = useControls("Torch & Beam", {
    torchPosX: { value: d.torchPos[0], min: -0.6, max: 0.6, step: 0.01 },
    torchPosY: { value: d.torchPos[1], min: 0.2, max: 1.6, step: 0.01 },
    torchPosZ: { value: d.torchPos[2], min: -0.4, max: 0.8, step: 0.01 },
    torchRotX: { value: d.torchRot[0], min: -Math.PI, max: Math.PI, step: 0.02 },
    torchRotY: { value: d.torchRot[1], min: -Math.PI, max: Math.PI, step: 0.02 },
    torchRotZ: { value: d.torchRot[2], min: -Math.PI, max: Math.PI, step: 0.02 },
    beamAngle: { value: d.beamAngle, min: 0.2, max: 2.5, step: 0.05 },
    beamLength: { value: d.beamLength, min: 0.2, max: 2.5, step: 0.05 },
    beamOpacity: { value: d.beamOpacity, min: 0, max: 0.8, step: 0.01 },
  });

  const megaProp = useControls("Megaphone", {
    megaPosX: { value: d.megaPos[0], min: -0.6, max: 0.6, step: 0.01 },
    megaPosY: { value: d.megaPos[1], min: 0.2, max: 1.6, step: 0.01 },
    megaPosZ: { value: d.megaPos[2], min: -0.4, max: 0.8, step: 0.01 },
    megaRotX: { value: d.megaRot[0], min: -Math.PI, max: Math.PI, step: 0.02 },
    megaRotY: { value: d.megaRot[1], min: -Math.PI, max: Math.PI, step: 0.02 },
    megaRotZ: { value: d.megaRot[2], min: -Math.PI, max: Math.PI, step: 0.02 },
  });

  const rightArm = useControls("Torch Hand (R)", {
    Forearm: folder({
      wristRx: { value: d.rightHand.wrist[0], min: -3.5, max: 1.5, step: 0.02 },
      wristRy: { value: d.rightHand.wrist[1], min: 4.0, max: 10.0, step: 0.02 },
      wristRz: { value: d.rightHand.wrist[2], min: -1.5, max: 3.0, step: 0.02 },
      elbowRx: { value: d.rightHand.elbow[0], min: -4.0, max: 1.0, step: 0.02 },
      elbowRy: { value: d.rightHand.elbow[1], min: 5.0, max: 10.0, step: 0.02 },
      elbowRz: { value: d.rightHand.elbow[2], min: -2.0, max: 2.0, step: 0.02 },
      handRx: { value: d.rightHand.handRot[0], min: -2.0, max: 2.0, step: 0.02 },
      handRy: { value: d.rightHand.handRot[1], min: -2.0, max: 2.0, step: 0.02 },
      handRz: { value: d.rightHand.handRot[2], min: -2.0, max: 2.0, step: 0.02 },
    }),
    Fingers: folder({
      index01R: { value: d.rightHand.index[0], min: -0.5, max: 2.0, step: 0.02 },
      index02R: { value: d.rightHand.index[1], min: -0.5, max: 2.0, step: 0.02 },
      index03R: { value: d.rightHand.index[2], min: -0.5, max: 2.0, step: 0.02 },
      middle01R: { value: d.rightHand.middle[0], min: -0.5, max: 2.0, step: 0.02 },
      middle02R: { value: d.rightHand.middle[1], min: -0.5, max: 2.0, step: 0.02 },
      middle03R: { value: d.rightHand.middle[2], min: -0.5, max: 2.0, step: 0.02 },
      ring01R: { value: d.rightHand.ring[0], min: -0.5, max: 2.0, step: 0.02 },
      ring02R: { value: d.rightHand.ring[1], min: -0.5, max: 2.0, step: 0.02 },
      ring03R: { value: d.rightHand.ring[2], min: -0.5, max: 2.0, step: 0.02 },
      pinky01R: { value: d.rightHand.pinky[0], min: -0.5, max: 2.0, step: 0.02 },
      pinky02R: { value: d.rightHand.pinky[1], min: -0.5, max: 2.0, step: 0.02 },
      pinky03R: { value: d.rightHand.pinky[2], min: -0.5, max: 2.0, step: 0.02 },
      thumb01R: { value: d.rightHand.thumb[0], min: -1.0, max: 2.0, step: 0.02 },
      thumb02R: { value: d.rightHand.thumb[1], min: -1.0, max: 2.0, step: 0.02 },
      thumb03R: { value: d.rightHand.thumb[2], min: -1.0, max: 2.0, step: 0.02 },
      thumbZR: { value: d.rightHand.thumbZ, min: -1.5, max: 1.5, step: 0.02 },
    }),
  });

  const leftArm = useControls("Megaphone Hand (L)", {
    Forearm: folder({
      wristLx: { value: d.leftHand.wrist[0], min: -1.0, max: 4.5, step: 0.02 },
      wristLy: { value: d.leftHand.wrist[1], min: 4.0, max: 10.0, step: 0.02 },
      wristLz: { value: d.leftHand.wrist[2], min: -1.5, max: 3.0, step: 0.02 },
      elbowLx: { value: d.leftHand.elbow[0], min: 0.0, max: 5.0, step: 0.02 },
      elbowLy: { value: d.leftHand.elbow[1], min: 5.0, max: 10.0, step: 0.02 },
      elbowLz: { value: d.leftHand.elbow[2], min: -2.0, max: 2.0, step: 0.02 },
      handLx: { value: d.leftHand.handRot[0], min: -2.0, max: 2.0, step: 0.02 },
      handLy: { value: d.leftHand.handRot[1], min: -2.0, max: 2.0, step: 0.02 },
      handLz: { value: d.leftHand.handRot[2], min: -2.0, max: 2.0, step: 0.02 },
    }),
    Fingers: folder({
      index01L: { value: d.leftHand.index[0], min: -0.5, max: 2.0, step: 0.02 },
      index02L: { value: d.leftHand.index[1], min: -0.5, max: 2.0, step: 0.02 },
      index03L: { value: d.leftHand.index[2], min: -0.5, max: 2.0, step: 0.02 },
      middle01L: { value: d.leftHand.middle[0], min: -0.5, max: 2.0, step: 0.02 },
      middle02L: { value: d.leftHand.middle[1], min: -0.5, max: 2.0, step: 0.02 },
      middle03L: { value: d.leftHand.middle[2], min: -0.5, max: 2.0, step: 0.02 },
      ring01L: { value: d.leftHand.ring[0], min: -0.5, max: 2.0, step: 0.02 },
      ring02L: { value: d.leftHand.ring[1], min: -0.5, max: 2.0, step: 0.02 },
      ring03L: { value: d.leftHand.ring[2], min: -0.5, max: 2.0, step: 0.02 },
      pinky01L: { value: d.leftHand.pinky[0], min: -0.5, max: 2.0, step: 0.02 },
      pinky02L: { value: d.leftHand.pinky[1], min: -0.5, max: 2.0, step: 0.02 },
      pinky03L: { value: d.leftHand.pinky[2], min: -0.5, max: 2.0, step: 0.02 },
      thumb01L: { value: d.leftHand.thumb[0], min: -1.0, max: 2.0, step: 0.02 },
      thumb02L: { value: d.leftHand.thumb[1], min: -1.0, max: 2.0, step: 0.02 },
      thumb03L: { value: d.leftHand.thumb[2], min: -1.0, max: 2.0, step: 0.02 },
      thumbZL: { value: d.leftHand.thumbZ, min: -1.5, max: 1.5, step: 0.02 },
    }),
  });

  const poseOverrides: GuardPoseOverrides = {
    rightHand: {
      wrist: [rightArm.wristRx, rightArm.wristRy, rightArm.wristRz],
      elbow: [rightArm.elbowRx, rightArm.elbowRy, rightArm.elbowRz],
      handRot: [rightArm.handRx, rightArm.handRy, rightArm.handRz],
      index: [rightArm.index01R, rightArm.index02R, rightArm.index03R],
      middle: [rightArm.middle01R, rightArm.middle02R, rightArm.middle03R],
      ring: [rightArm.ring01R, rightArm.ring02R, rightArm.ring03R],
      pinky: [rightArm.pinky01R, rightArm.pinky02R, rightArm.pinky03R],
      thumb: [rightArm.thumb01R, rightArm.thumb02R, rightArm.thumb03R],
      thumbZ: rightArm.thumbZR,
    },
    leftHand: {
      wrist: [leftArm.wristLx, leftArm.wristLy, leftArm.wristLz],
      elbow: [leftArm.elbowLx, leftArm.elbowLy, leftArm.elbowLz],
      handRot: [leftArm.handLx, leftArm.handLy, leftArm.handLz],
      index: [leftArm.index01L, leftArm.index02L, leftArm.index03L],
      middle: [leftArm.middle01L, leftArm.middle02L, leftArm.middle03L],
      ring: [leftArm.ring01L, leftArm.ring02L, leftArm.ring03L],
      pinky: [leftArm.pinky01L, leftArm.pinky02L, leftArm.pinky03L],
      thumb: [leftArm.thumb01L, leftArm.thumb02L, leftArm.thumb03L],
      thumbZ: leftArm.thumbZL,
    },
    torchPos: [torchBeam.torchPosX, torchBeam.torchPosY, torchBeam.torchPosZ],
    torchRot: [torchBeam.torchRotX, torchBeam.torchRotY, torchBeam.torchRotZ],
    beamAngle: torchBeam.beamAngle,
    beamLength: torchBeam.beamLength,
    beamOpacity: torchBeam.beamOpacity,
    megaPos: [megaProp.megaPosX, megaProp.megaPosY, megaProp.megaPosZ],
    megaRot: [megaProp.megaRotX, megaProp.megaRotY, megaProp.megaRotZ],
    eyelidBlink: face.eyelidBlink,
    faceKey2: face.faceKey2,
    eyebrowY: face.eyebrowY,
    eyebrowTilt: face.eyebrowTilt,
    headPitch: face.headPitch,
    headYaw: face.headYaw,
  };

  async function handleCopyPose() {
    const json = JSON.stringify(poseOverrides, null, 2);
    try {
      await navigator.clipboard.writeText(json);
    } catch {
      // Fallback ignored in headless browsers
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className="min-h-screen bg-[#050a12] text-white flex flex-col">
      <Leva collapsed={false} oneLineLabels />

      <header className="border-b border-white/15 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-white">
            Dev Pose Editor <span className="text-[#E0A526]">(/pose-editor)</span>
          </h1>
          <p className="text-xs text-white/70">
            Note: character.glb has no mouth/jaw bone or smile morph target, and no separate pupil/eyeball aim bones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {CAMERA_VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setViewMode(v.id)}
              className={`px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                viewMode === v.id
                  ? "border-[#E0A526] bg-[#E0A526] text-[#050a12]"
                  : "border-white/25 bg-[#0b1626] text-white hover:border-[#E0A526]"
              }`}
            >
              {v.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setNightVision((prev) => !prev)}
            className={`px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
              nightVision
                ? "border-emerald-400 bg-emerald-400 text-[#050a12]"
                : "border-white/25 bg-[#0b1626] text-white"
            }`}
          >
            {nightVision ? "Night Vision: ON" : "Night Vision: OFF"}
          </button>

          <button
            id="copy-pose-btn"
            type="button"
            onClick={handleCopyPose}
            className="px-4 py-1.5 text-xs font-bold bg-[#E0A526] text-[#050a12] cursor-pointer hover:brightness-95"
          >
            {copied ? "Copied JSON!" : "Copy pose"}
          </button>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_340px]">
        <div
          className="relative min-h-[560px] flex items-center justify-center"
          style={{
            background:
              "radial-gradient(ellipse at 50% 90%, rgba(224, 165, 38, 0.25), transparent 65%)",
          }}
        >
          <div className="h-[540px] w-full max-w-[780px]">
            <ReferenceGuardModel
              key={viewMode}
              equipment={{
                cameraName: "4MP Bullet CCTV",
                cameraRent: 1450,
                routerName: "Industrial 4G/5G WiFi",
                routerRent: 2400,
              }}
              viewMode={viewMode}
              nightVision={nightVision}
              poseOverrides={poseOverrides}
            />
          </div>
        </div>

        <aside className="border-t lg:border-t-0 lg:border-l border-white/15 bg-[#0b1626] p-4 overflow-auto max-h-[600px]">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#E0A526] mb-2">
            Exported Pose JSON
          </p>
          <pre
            id="pose-json-preview"
            className="text-[11px] leading-relaxed text-white/85 whitespace-pre-wrap break-all font-mono"
          >
            {JSON.stringify(poseOverrides, null, 2)}
          </pre>
        </aside>
      </div>
    </main>
  );
}

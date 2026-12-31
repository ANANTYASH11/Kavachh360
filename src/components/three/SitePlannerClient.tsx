"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Camera,
  Eye,
  Moon,
  Plus,
  RotateCcw,
  RotateCw,
  Sun,
  Trash2,
  Wifi,
} from "lucide-react";
import type { PlacedDevice, PlannerDeviceType } from "./SitePlannerCanvas";

const SitePlannerCanvas = dynamic(() => import("./SitePlannerCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#25282C] text-[#D6D3CD]">
      <RotateCw className="h-6 w-6 animate-spin text-[#E85D04]" />
      <span className="mt-2 font-mono text-xs">Loading 3D Construction Site...</span>
    </div>
  ),
});

export function SitePlannerClient({
  deviceTypes,
}: {
  deviceTypes: PlannerDeviceType[];
}) {
  const defaultCam =
    deviceTypes.find((d) => d.slug === "solar-4g-camera-pole") ??
    deviceTypes.find((d) => d.cameraRangeMeters) ??
    deviceTypes[0];
  const defaultWifi =
    deviceTypes.find((d) => d.wifiRangeMeters) ?? deviceTypes[0];

  const [devices, setDevices] = useState<PlacedDevice[]>(() => [
    {
      uid: "dev-1",
      serviceSlug: defaultCam?.slug ?? "solar-4g-camera-pole",
      modelUrl: defaultCam?.modelUrl,
      label: defaultCam?.name ?? "Solar 4G Camera Pole",
      kind: "camera",
      x: -4,
      z: 14,
      rotationDeg: 180,
      fovDeg: defaultCam?.cameraFovDeg ?? 90,
      rangeMeters: defaultCam?.cameraRangeMeters ?? 35,
    },
    {
      uid: "dev-2",
      serviceSlug: defaultCam?.slug ?? "4mp-ip-bullet-cctv",
      modelUrl: defaultCam?.modelUrl,
      label: defaultCam?.name ?? "4MP Bullet CCTV",
      kind: "camera",
      x: 15,
      z: -12,
      rotationDeg: 225,
      fovDeg: defaultCam?.cameraFovDeg ?? 88,
      rangeMeters: defaultCam?.cameraRangeMeters ?? 30,
    },
    {
      uid: "dev-3",
      serviceSlug: defaultWifi?.slug ?? "site-wifi-4g-5g-router",
      modelUrl: defaultWifi?.modelUrl,
      label: defaultWifi?.name ?? "4G/5G Site WiFi",
      kind: "wifi",
      x: -11,
      z: 7,
      rotationDeg: 0,
      fovDeg: 360,
      rangeMeters: defaultWifi?.wifiRangeMeters ?? 45,
    },
  ]);

  const [selectedUid, setSelectedUid] = useState<string | null>("dev-1");
  const [isNight, setIsNight] = useState(false);
  const [povUid, setPovUid] = useState<string | null>(null);
  const [canRender3D, setCanRender3D] = useState(true);

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      if (!(c.getContext("webgl2") || c.getContext("webgl"))) {
        setCanRender3D(false);
      }
    } catch {
      setCanRender3D(false);
    }
  }, []);

  const selected = devices.find((d) => d.uid === selectedUid) ?? null;

  function addDevice(type: PlannerDeviceType) {
    const isWifi = Boolean(type.wifiRangeMeters);
    const uid = `dev-${Date.now()}`;
    const newDev: PlacedDevice = {
      uid,
      serviceSlug: type.slug,
      modelUrl: type.modelUrl,
      label: type.name,
      kind: isWifi ? "wifi" : "camera",
      x: 0,
      z: 4,
      rotationDeg: 0,
      fovDeg: type.cameraFovDeg ?? 85,
      rangeMeters: isWifi ? type.wifiRangeMeters ?? 45 : type.cameraRangeMeters ?? 30,
    };
    setDevices((prev) => [...prev, newDev]);
    setSelectedUid(uid);
  }

  function updateSelected(patch: Partial<PlacedDevice>) {
    if (!selectedUid) return;
    setDevices((prev) =>
      prev.map((d) => (d.uid === selectedUid ? { ...d, ...patch } : d))
    );
  }

  function removeSelected() {
    if (!selectedUid) return;
    if (povUid === selectedUid) setPovUid(null);
    setDevices((prev) => prev.filter((d) => d.uid !== selectedUid));
    setSelectedUid(null);
  }

  const quoteSetupParam = encodeURIComponent(
    JSON.stringify(
      devices.map((d) => ({
        slug: d.serviceSlug,
        label: d.label,
        x: d.x,
        z: d.z,
        rotationDeg: d.rotationDeg,
      }))
    )
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* 3D Viewport */}
      <div className="lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border border-b-0 border-white/15 bg-[#0b1626] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsNight(!isNight)}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                isNight
                  ? "border-[#E0A526] bg-[#E0A526] text-[#050a12]"
                  : "border-white/25 bg-[#050a12] text-white hover:border-[#E0A526]"
              }`}
            >
              {isNight ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5 text-[#E0A526]" />}
              {isNight ? "Night Mode" : "Day Mode"}
            </button>

            {selected?.kind === "camera" && (
              <button
                type="button"
                onClick={() => setPovUid(povUid === selected.uid ? null : selected.uid)}
                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  povUid
                    ? "border-[#E0A526] bg-[#E0A526] text-[#050a12]"
                    : "border-white/25 bg-[#050a12] text-white hover:border-[#E0A526]"
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                {povUid ? "Exit Camera View" : "View from Camera"}
              </button>
            )}
          </div>
          <span className="font-mono text-[11px] text-white/60">
            Click a device to select · Click ground to move it
          </span>
        </div>

        <div className="relative h-[440px] sm:h-[520px] w-full border border-white/15 bg-[#050a12]">
          {canRender3D ? (
            <SitePlannerCanvas
              devices={devices}
              selectedUid={selectedUid}
              isNight={isNight}
              povUid={povUid}
              onSelect={setSelectedUid}
              onMoveSelected={(x, z) => updateSelected({ x, z })}
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm text-white/75">
              WebGL is unavailable in this browser. Use the Quote Builder to configure your site
              equipment.
            </div>
          )}

          {povUid && (
            <div className="pointer-events-none absolute top-3 left-3 border border-[#E0A526] bg-[#050a12]/90 px-3 py-1.5 font-mono text-xs text-white">
              CAMERA POV · {selected?.label} ({selected?.fovDeg}° FOV / {selected?.rangeMeters}m)
            </div>
          )}
        </div>

        <p className="mt-2 text-xs text-white/60">
          <strong className="text-white">Note:</strong> Coverage cones and WiFi radii are generated from product
          specifications in our database. Actual coverage is approximate and requires an
          on-site survey to account for obstructions and signal conditions.
        </p>
      </div>

      {/* Controls Sidebar */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="border border-white/15 bg-[#0b1626] p-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
            Add Equipment to Site
          </h2>
          <div className="mt-3 space-y-2">
            {deviceTypes
              .filter((t) => t.cameraRangeMeters || t.wifiRangeMeters)
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => addDevice(t)}
                  className="flex w-full items-center justify-between border border-white/15 bg-[#050a12] px-3 py-2 text-left text-xs font-medium text-white hover:border-[#E0A526] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    {t.wifiRangeMeters ? (
                      <Wifi className="h-3.5 w-3.5 text-sky-400" />
                    ) : (
                      <Camera className="h-3.5 w-3.5 text-[#E0A526]" />
                    )}
                    {t.name}
                  </span>
                  <Plus className="h-3.5 w-3.5 text-white/60" />
                </button>
              ))}
          </div>
        </div>

        {selected && (
          <div className="border border-white/15 bg-[#0b1626] p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-xs uppercase tracking-wider text-white">
                Selected: {selected.label}
              </h2>
              <button
                type="button"
                onClick={removeSelected}
                aria-label="Remove selected device"
                className="text-red-400 hover:text-red-300 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-medium text-white/75">
                  Rotate Aim ({selected.rotationDeg}°)
                </label>
                <input
                  type="range"
                  min={0}
                  max={355}
                  step={5}
                  value={selected.rotationDeg}
                  onChange={(e) =>
                    updateSelected({ rotationDeg: Number(e.target.value) })
                  }
                  className="mt-1 w-full accent-[#E0A526]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono text-white">
                <div className="border border-white/15 bg-[#050a12] p-2">
                  X: {selected.x}m
                </div>
                <div className="border border-white/15 bg-[#050a12] p-2">
                  Z: {selected.z}m
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="border border-[#E0A526]/40 bg-[#0b1626] p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
            Placed Units ({devices.length})
          </p>
          <ul className="mt-2 space-y-1 text-xs text-white/80">
            {devices.map((d) => (
              <li
                key={d.uid}
                className={`flex justify-between cursor-pointer py-0.5 ${
                  d.uid === selectedUid ? "text-[#E0A526] font-semibold" : ""
                }`}
                onClick={() => setSelectedUid(d.uid)}
              >
                <span>{d.label}</span>
                <span className="font-mono">{d.rangeMeters}m</span>
              </li>
            ))}
          </ul>

          <Link
            href={`/quote?setup=${quoteSetupParam}`}
            className="mt-4 block w-full bg-[#E0A526] px-4 py-2.5 text-center text-sm font-bold text-[#050a12] hover:brightness-95"
          >
            Get Quote for This Setup
          </Link>
        </div>
      </aside>
    </div>
  );
}

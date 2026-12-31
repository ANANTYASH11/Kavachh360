import { redirect } from "next/navigation";
import { Battery, Signal, Sun, Wifi } from "lucide-react";
import { getSession } from "@/lib/auth";
import { telemetryProvider } from "@/lib/device-telemetry";
import { PortalShell } from "@/components/PortalShell";

export const dynamic = "force-dynamic";

export default async function PortalEquipmentPage() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (!user.customerProfile) redirect("/admin");

  const devices = await telemetryProvider.getCustomerDeviceStatuses(
    user.customerProfile.id
  );

  return (
    <PortalShell user={user} activePath="/portal/equipment">
      <div className="border-b border-[#CBD5E1] pb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-xs uppercase text-[#0F2A47]">Hardware Telemetry</p>
          <h1 className="text-2xl font-bold text-[#050A12]">Rented Equipment Status</h1>
        </div>
        <span className="border border-[#CBD5E1] bg-white px-2.5 py-1 font-mono text-[11px] text-[#475569]">
          Source: Mock Telemetry Adapter (Hardware-Ready Interface)
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {devices.map((dev) => (
          <div key={dev.equipmentItemId} className="border border-[#CBD5E1] bg-white p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs text-[#475569]">
                  {dev.assetTag} · {dev.serialNumber}
                </p>
                <h2 className="mt-1 text-base font-bold text-[#050A12]">{dev.modelName}</h2>
                <p className="text-xs text-[#475569]">Site: {dev.siteName}</p>
              </div>
              <span
                className={`px-2.5 py-0.5 font-mono text-xs font-semibold ${
                  dev.isOnline
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-300"
                    : "bg-red-50 text-red-800 border border-red-300"
                }`}
              >
                {dev.isOnline ? "ONLINE" : "OFFLINE"}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#EFECE6] pt-4 font-mono text-xs">
              <div className="flex items-center gap-2">
                <Signal className="h-4 w-4 text-[#0F2A47]" />
                <span>Signal: {dev.signalStrengthDbm ?? "--"} dBm</span>
              </div>
              <div className="flex items-center gap-2">
                <Wifi className="h-4 w-4 text-[#0F2A47]" />
                <span>Storage: {dev.storageUsedPercent ?? "--"}%</span>
              </div>
              {dev.batteryPercent !== null && (
                <div className="flex items-center gap-2">
                  <Battery className="h-4 w-4 text-[#0F2A47]" />
                  <span>Battery: {dev.batteryPercent}%</span>
                </div>
              )}
              {dev.solarChargingWatts !== null && (
                <div className="flex items-center gap-2">
                  <Sun className="h-4 w-4 text-[#0F2A47]" />
                  <span>Solar: {dev.solarChargingWatts} W</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </PortalShell>
  );
}

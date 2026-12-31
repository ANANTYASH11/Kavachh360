import { prisma } from "@/lib/prisma";

export interface DeviceHealthStatus {
  equipmentItemId: string;
  serialNumber: string;
  assetTag: string;
  modelName: string;
  siteName: string;
  isOnline: boolean;
  signalStrengthDbm: number | null;
  batteryPercent: number | null;
  solarChargingWatts: number | null;
  storageUsedPercent: number | null;
  firmwareVersion: string | null;
  lastHeartbeatAt: Date | null;
  source: "MOCK_TELEMETRY" | "LIVE_HARDWARE";
}

export interface DeviceTelemetryProvider {
  getCustomerDeviceStatuses(customerId: string): Promise<DeviceHealthStatus[]>;
}

class MockDatabaseTelemetryProvider implements DeviceTelemetryProvider {
  async getCustomerDeviceStatuses(customerId: string): Promise<DeviceHealthStatus[]> {
    const allocations = await prisma.bookingEquipment.findMany({
      where: {
        returnedAt: null,
        booking: { customerId },
      },
      include: {
        booking: { include: { site: { select: { name: true } } } },
        equipmentItem: {
          include: {
            model: { select: { name: true } },
            telemetry: true,
          },
        },
      },
    });

    return allocations.map((a) => ({
      equipmentItemId: a.equipmentItem.id,
      serialNumber: a.equipmentItem.serialNumber,
      assetTag: a.equipmentItem.assetTag,
      modelName: a.equipmentItem.model.name,
      siteName: a.booking.site.name,
      isOnline: a.equipmentItem.telemetry?.isOnline ?? true,
      signalStrengthDbm: a.equipmentItem.telemetry?.signalStrengthDbm ?? -68,
      batteryPercent: a.equipmentItem.telemetry?.batteryPercent ?? null,
      solarChargingWatts: a.equipmentItem.telemetry?.solarChargingWatts ?? null,
      storageUsedPercent: a.equipmentItem.telemetry?.storageUsedPercent ?? 35,
      firmwareVersion: a.equipmentItem.telemetry?.firmwareVersion ?? "v5.7.12-cw",
      lastHeartbeatAt: a.equipmentItem.telemetry?.lastHeartbeatAt ?? new Date(),
      source: "MOCK_TELEMETRY",
    }));
  }
}

export const telemetryProvider: DeviceTelemetryProvider =
  new MockDatabaseTelemetryProvider();

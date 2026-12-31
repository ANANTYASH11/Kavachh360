import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { BookingStatus, PrismaClient } from "../src/generated/prisma/client";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

describe("Booking Equipment Overlap Prevention (PostgreSQL btree_gist)", () => {
  afterAll(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

  it("prevents booking the same serialized device for overlapping dates at the DB level", async () => {
    const existing = await prisma.bookingEquipment.findFirst({
      where: { returnedAt: null },
      include: { booking: true },
    });
    expect(existing).not.toBeNull();
    if (!existing) return;

    // Create a second temporary booking overlapping the existing allocation's dates
    const tempBooking = await prisma.booking.create({
      data: {
        bookingNumber: `BK-TEST-${Date.now()}`,
        customerId: existing.booking.customerId,
        siteId: existing.booking.siteId,
        status: BookingStatus.CONFIRMED,
        startDate: existing.startDate,
        endDate: existing.endDate,
        monthlyRate: 5000,
        depositAmount: 5000,
      },
    });

    let caught = false;
    try {
      await prisma.bookingEquipment.create({
        data: {
          bookingId: tempBooking.id,
          equipmentItemId: existing.equipmentItemId,
          startDate: existing.startDate,
          endDate: existing.endDate,
        },
      });
    } catch {
      // PostgreSQL exclusion constraint prevent_double_booking_equipment (23P01) fires
      caught = true;
    } finally {
      await prisma.booking.delete({ where: { id: tempBooking.id } });
    }

    expect(caught).toBe(true);
  });
});

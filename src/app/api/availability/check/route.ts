import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { BookingStatus, EquipmentStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const checkSchema = z.object({
  startDate: z.string().min(8),
  endDate: z.string().min(8),
  items: z.array(
    z.object({
      slug: z.string().min(1),
      quantity: z.number().int().min(1).max(100),
    })
  ),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = checkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid availability query." },
        { status: 400 }
      );
    }

    const start = new Date(parsed.data.startDate);
    const end = new Date(parsed.data.endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return NextResponse.json(
        { error: "End date must be after start date." },
        { status: 400 }
      );
    }

    const slugs = parsed.data.items.map((i) => i.slug);
    const services = await prisma.service.findMany({
      where: { slug: { in: slugs }, isActive: true },
      select: {
        id: true,
        slug: true,
        category: true,
        equipmentModels: {
          select: {
            items: {
              where: {
                status: {
                  in: [
                    EquipmentStatus.AVAILABLE,
                    EquipmentStatus.RESERVED,
                    EquipmentStatus.DEPLOYED,
                  ],
                },
              },
              select: {
                id: true,
                bookingAllocations: {
                  where: {
                    returnedAt: null,
                    startDate: { lte: end },
                    endDate: { gte: start },
                    booking: {
                      status: {
                        notIn: [BookingStatus.CANCELLED, BookingStatus.COMPLETED],
                      },
                    },
                  },
                  select: { id: true },
                },
              },
            },
          },
        },
      },
    });

    const results: Record<
      string,
      { totalStock: number; availableCount: number; sufficient: boolean }
    > = {};

    for (const reqItem of parsed.data.items) {
      const svc = services.find((s) => s.slug === reqItem.slug);
      if (!svc) {
        results[reqItem.slug] = { totalStock: 0, availableCount: 0, sufficient: false };
        continue;
      }

      // Managed services without serialized hardware are always available
      if (svc.category === "SERVICE") {
        results[reqItem.slug] = {
          totalStock: 99,
          availableCount: 99,
          sufficient: true,
        };
        continue;
      }

      const allItems = svc.equipmentModels.flatMap((m) => m.items);
      const totalStock = allItems.length;
      const availableCount = allItems.filter(
        (it) => it.bookingAllocations.length === 0
      ).length;

      // If yard inventory hasn't been seeded for this SKU yet, allow reservation for dispatch
      const effectiveAvailable = totalStock === 0 ? 10 : availableCount;

      results[reqItem.slug] = {
        totalStock,
        availableCount: effectiveAvailable,
        sufficient: effectiveAvailable >= reqItem.quantity,
      };
    }

    return NextResponse.json({ availability: results });
  } catch (err) {
    console.error("Availability check error:", err);
    return NextResponse.json(
      { error: "Could not check availability." },
      { status: 500 }
    );
  }
}

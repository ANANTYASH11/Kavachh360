import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  BookingStatus,
  DepositStatus,
  EquipmentStatus,
  InvoiceStatus,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";

const checkoutSchema = z.object({
  startDate: z.string().min(8),
  endDate: z.string().min(8),
  siteName: z.string().trim().min(2).max(120),
  siteType: z.string().trim().min(2).max(60),
  siteAddress: z.string().trim().min(5).max(300),
  city: z.string().trim().min(2).max(80),
  idProofType: z.enum(["AADHAAR", "PAN", "GST_CERT", "COMPANY_ID"]),
  idProofNumber: z.string().trim().min(4).max(32),
  agreementAccepted: z.literal(true),
  couponCode: z.string().trim().optional(),
  installationSlot: z.string().trim().max(80).optional(),
  items: z
    .array(
      z.object({
        slug: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  const limited = checkRateLimit(req, "checkout-create", 15, 60_000);
  if (limited) return limited;

  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please complete all required checkout, ID, and agreement fields." },
        { status: 400 }
      );
    }

    const startDate = new Date(parsed.data.startDate);
    const endDate = new Date(parsed.data.endDate);
    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate <= startDate
    ) {
      return NextResponse.json(
        { error: "Rental end date must be after start date." },
        { status: 400 }
      );
    }

    // Ensure customerProfile exists
    let customerId = user.customerProfile?.id;
    if (!customerId) {
      const createdProfile = await prisma.customerProfile.create({
        data: {
          userId: user.id,
          companyName: user.name,
          billingAddress: parsed.data.siteAddress,
          city: parsed.data.city,
        },
      });
      customerId = createdProfile.id;
    }

    const slugs = parsed.data.items.map((i) => i.slug);
    const services = await prisma.service.findMany({
      where: { slug: { in: slugs }, isActive: true },
      include: {
        equipmentModels: {
          include: {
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
              include: {
                bookingAllocations: {
                  where: {
                    returnedAt: null,
                    startDate: { lte: endDate },
                    endDate: { gte: startDate },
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

    if (services.length !== slugs.length) {
      return NextResponse.json(
        { error: "One or more selected items are no longer active." },
        { status: 400 }
      );
    }

    let monthlySubtotal = 0;
    let setupTotal = 0;
    const allocationIds: string[] = [];
    const lineItemsData: {
      description: string;
      quantity: number;
      unitPrice: number;
      total: number;
    }[] = [];

    for (const reqItem of parsed.data.items) {
      const svc = services.find((s) => s.slug === reqItem.slug)!;
      monthlySubtotal += svc.baseMonthlyRate * reqItem.quantity;
      setupTotal += svc.setupFee * reqItem.quantity;

      lineItemsData.push({
        description: `${svc.name} (Monthly Rental)`,
        quantity: reqItem.quantity,
        unitPrice: svc.baseMonthlyRate,
        total: svc.baseMonthlyRate * reqItem.quantity,
      });

      if (svc.setupFee > 0) {
        lineItemsData.push({
          description: `${svc.name} (One-Time Setup)`,
          quantity: reqItem.quantity,
          unitPrice: svc.setupFee,
          total: svc.setupFee * reqItem.quantity,
        });
      }

      if (svc.category !== "SERVICE") {
        const allItems = svc.equipmentModels.flatMap((m) => m.items);
        if (allItems.length > 0) {
          const freeItems = allItems.filter(
            (it) => it.bookingAllocations.length === 0
          );
          if (freeItems.length < reqItem.quantity) {
            return NextResponse.json(
              {
                error: `Insufficient stock for ${svc.name} on selected dates (${freeItems.length} available).`,
              },
              { status: 409 }
            );
          }
          for (let i = 0; i < reqItem.quantity; i++) {
            allocationIds.push(freeItems[i].id);
          }
        }
      }
    }

    // Validate coupon server-side if provided
    let discountAmount = 0;
    let appliedCouponCode: string | null = null;
    if (parsed.data.couponCode) {
      const code = parsed.data.couponCode.toUpperCase();
      const coupon = await prisma.coupon.findUnique({ where: { code } });
      const now = new Date();
      if (
        coupon &&
        coupon.isActive &&
        now >= coupon.validFrom &&
        now <= coupon.validUntil &&
        (coupon.usageLimit === null || coupon.usedCount < coupon.usageLimit) &&
        monthlySubtotal >= coupon.minMonthlyOrder
      ) {
        discountAmount =
          coupon.discountType === "PERCENT"
            ? Math.round((monthlySubtotal * coupon.discountValue) / 100)
            : coupon.discountValue;
        if (coupon.maxDiscount !== null) {
          discountAmount = Math.min(discountAmount, coupon.maxDiscount);
        }
        discountAmount = Math.min(discountAmount, monthlySubtotal);
        appliedCouponCode = coupon.code;
      }
    }

    const netMonthly = Math.max(0, monthlySubtotal - discountAmount);
    const taxableSubtotal = netMonthly + setupTotal;
    const gstAmount = Math.round(taxableSubtotal * 0.18);
    const depositAmount = Math.round(monthlySubtotal * 1.5);
    const totalAmount = taxableSubtotal + gstAmount + depositAmount;

    if (discountAmount > 0 && appliedCouponCode) {
      lineItemsData.push({
        description: `Coupon Discount (${appliedCouponCode})`,
        quantity: 1,
        unitPrice: -discountAmount,
        total: -discountAmount,
      });
    }
    lineItemsData.push({
      description: "Refundable Security Deposit (0% GST)",
      quantity: 1,
      unitPrice: depositAmount,
      total: depositAmount,
    });

    const bookingNumber = `BK-${Date.now().toString().slice(-6)}`;
    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;

    const result = await prisma.$transaction(async (tx) => {
      const site = await tx.site.create({
        data: {
          customerId: customerId!,
          name: parsed.data.siteName,
          siteType: parsed.data.siteType,
          address: parsed.data.siteAddress,
          city: parsed.data.city,
          contactName: user.name,
          contactPhone: user.phone,
        },
      });

      const booking = await tx.booking.create({
        data: {
          bookingNumber,
          customerId: customerId!,
          siteId: site.id,
          status: BookingStatus.PENDING_DEPOSIT,
          startDate,
          endDate,
          monthlyRate: netMonthly,
          depositAmount,
          couponCode: appliedCouponCode,
          discountAmount,
          idProofType: parsed.data.idProofType,
          idProofNumber: parsed.data.idProofNumber,
          agreementAcceptedAt: new Date(),
          installationSlot: parsed.data.installationSlot || null,
          trackingStage: "BOOKED",
        },
      });

      if (allocationIds.length > 0) {
        await tx.bookingEquipment.createMany({
          data: allocationIds.map((equipmentItemId) => ({
            bookingId: booking.id,
            equipmentItemId,
            startDate,
            endDate,
          })),
        });
      }

      await tx.securityDeposit.create({
        data: {
          bookingId: booking.id,
          customerId: customerId!,
          amountHeld: depositAmount,
          status: DepositStatus.HELD,
        },
      });

      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          bookingId: booking.id,
          customerId: customerId!,
          status: InvoiceStatus.ISSUED,
          issueDate: new Date(),
          dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
          subtotal: taxableSubtotal + depositAmount,
          gstAmount,
          totalAmount,
          lineItems: {
            create: lineItemsData,
          },
        },
      });

      if (appliedCouponCode) {
        await tx.coupon.update({
          where: { code: appliedCouponCode },
          data: { usedCount: { increment: 1 } },
        });
      }

      return { booking, invoice };
    });

    await recordAuditLog({
      actorId: user.id,
      action: "CHECKOUT_BOOKING_CREATED",
      entityType: "Booking",
      entityId: result.booking.id,
      metadata: {
        bookingNumber: result.booking.bookingNumber,
        invoiceNumber: result.invoice.invoiceNumber,
        totalAmount,
        couponCode: appliedCouponCode,
      },
      ipAddress: req.headers.get("x-forwarded-for") ?? null,
    });

    return NextResponse.json({
      bookingId: result.booking.id,
      bookingNumber: result.booking.bookingNumber,
      invoiceId: result.invoice.id,
      invoiceNumber: result.invoice.invoiceNumber,
      totalAmount,
    });
  } catch (err) {
    console.error("Checkout error:", err);
    return NextResponse.json({ error: "Checkout failed." }, { status: 500 });
  }
}

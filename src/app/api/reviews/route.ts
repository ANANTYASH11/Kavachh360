import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { BookingStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const reviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10).max(600),
});

export async function GET() {
  const reviews = await prisma.review.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
    take: 12,
    include: {
      customer: { select: { companyName: true } },
    },
  });
  return NextResponse.json({ reviews });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse || !user) return errorResponse!;
  if (!user.customerProfile) {
    return NextResponse.json({ error: "Customer profile required." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide a rating (1-5) and at least 10 characters." },
      { status: 400 }
    );
  }

  const booking = await prisma.booking.findFirst({
    where: {
      id: parsed.data.bookingId,
      customerId: user.customerProfile.id,
      status: BookingStatus.COMPLETED,
    },
    include: { site: { select: { city: true } } },
  });

  if (!booking) {
    return NextResponse.json(
      { error: "Only completed rentals by your account can be reviewed." },
      { status: 403 }
    );
  }

  const existing = await prisma.review.findUnique({
    where: { bookingId: booking.id },
  });
  if (existing) {
    return NextResponse.json(
      { error: "A review has already been submitted for this booking." },
      { status: 409 }
    );
  }

  const review = await prisma.review.create({
    data: {
      bookingId: booking.id,
      customerId: user.customerProfile.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      siteCity: booking.site.city,
      isPublished: true,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "VERIFIED_REVIEW_CREATED",
    entityType: "Review",
    entityId: review.id,
    metadata: { bookingId: booking.id, rating: review.rating },
  });

  return NextResponse.json({ review }, { status: 201 });
}

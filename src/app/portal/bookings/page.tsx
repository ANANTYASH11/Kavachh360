import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PortalShell } from "@/components/PortalShell";
import { PortalBookingsClient } from "@/components/PortalBookingsClient";

export const dynamic = "force-dynamic";

export default async function PortalBookingsPage() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (!user.customerProfile) redirect("/admin");

  const bookings = await prisma.booking.findMany({
    where: { customerId: user.customerProfile.id },
    orderBy: { createdAt: "desc" },
    include: {
      site: { select: { name: true, city: true } },
      review: { select: { rating: true, comment: true } },
      _count: { select: { equipmentAllocations: true } },
    },
  });

  const serialized = bookings.map((b) => ({
    id: b.id,
    bookingNumber: b.bookingNumber,
    status: b.status,
    trackingStage: b.trackingStage,
    installationSlot: b.installationSlot ?? "",
    startDate: b.startDate.toISOString().slice(0, 10),
    endDate: b.endDate.toISOString().slice(0, 10),
    monthlyRate: b.monthlyRate,
    siteName: b.site.name,
    siteCity: b.site.city,
    equipmentCount: b._count.equipmentAllocations,
    hasReview: Boolean(b.review),
  }));

  return (
    <PortalShell user={user} activePath="/portal/bookings">
      <div className="border-b border-[#CBD5E1] pb-4">
        <p className="font-mono text-xs uppercase text-[#0F2A47]">Rentals</p>
        <h1 className="text-2xl font-bold text-[#050A12]">
          Your Bookings &amp; Order Tracking
        </h1>
      </div>
      <PortalBookingsClient bookings={serialized} />
    </PortalShell>
  );
}

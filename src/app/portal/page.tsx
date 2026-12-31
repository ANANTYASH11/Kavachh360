import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatInr } from "@/lib/pricing";
import { telemetryProvider } from "@/lib/device-telemetry";
import { PortalShell } from "@/components/PortalShell";

export const dynamic = "force-dynamic";

export default async function PortalHomePage() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (!user.customerProfile) {
    redirect("/admin");
  }

  const customerId = user.customerProfile.id;
  const [bookings, invoices, deposits, devices, openTickets] = await Promise.all([
    prisma.booking.findMany({
      where: { customerId },
      include: { site: { select: { name: true } } },
    }),
    prisma.invoice.findMany({
      where: { customerId },
      orderBy: { dueDate: "asc" },
    }),
    prisma.securityDeposit.aggregate({
      where: { customerId, status: "HELD" },
      _sum: { amountHeld: true },
    }),
    telemetryProvider.getCustomerDeviceStatuses(customerId),
    prisma.supportTicket.count({
      where: { customerId, status: { in: ["OPEN", "IN_PROGRESS"] } },
    }),
  ]);

  const unpaidInvoice = invoices.find((i) => i.status !== "PAID" && i.status !== "VOID");
  const onlineCount = devices.filter((d) => d.isOnline).length;

  return (
    <PortalShell user={user} activePath="/portal">
      <div className="border-b border-[#CBD5E1] pb-5">
        <p className="font-mono text-xs uppercase tracking-wider text-[#0F2A47]">
          {user.customerProfile.companyName}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#050A12]">Welcome, {user.name}</h1>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-[#CBD5E1] bg-white p-5">
          <p className="font-mono text-xs uppercase text-[#475569]">Active Bookings</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#050A12]">
            {bookings.length}
          </p>
          <Link href="/portal/bookings" className="mt-2 inline-block text-xs text-[#0F2A47] underline">
            Manage extensions / pickup
          </Link>
        </div>

        <div className="border border-[#CBD5E1] bg-white p-5">
          <p className="font-mono text-xs uppercase text-[#475569]">Rented Devices Online</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700">
            {onlineCount} / {devices.length}
          </p>
          <Link href="/portal/equipment" className="mt-2 inline-block text-xs text-[#0F2A47] underline">
            View device telemetry
          </Link>
        </div>

        <div className="border border-[#CBD5E1] bg-white p-5">
          <p className="font-mono text-xs uppercase text-[#475569]">Next Invoice Due</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#050A12]">
            {unpaidInvoice
              ? formatInr(unpaidInvoice.totalAmount - unpaidInvoice.paidAmount)
              : "₹0"}
          </p>
          <Link href="/portal/invoices" className="mt-2 inline-block text-xs text-[#0F2A47] underline">
            View &amp; pay invoices
          </Link>
        </div>

        <div className="border border-[#CBD5E1] bg-white p-5">
          <p className="font-mono text-xs uppercase text-[#475569]">Deposit Held / Tickets</p>
          <p className="mt-2 font-mono text-xl font-bold text-[#050A12]">
            {formatInr(deposits._sum.amountHeld ?? 0)}
          </p>
          <Link href="/portal/support" className="mt-2 inline-block text-xs text-[#0F2A47] underline">
            {openTickets} open support ticket(s)
          </Link>
        </div>
      </div>
    </PortalShell>
  );
}

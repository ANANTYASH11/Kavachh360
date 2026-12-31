import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PortalShell } from "@/components/PortalShell";
import { PortalInvoicesClient } from "@/components/PortalInvoicesClient";

export const dynamic = "force-dynamic";

export default async function PortalInvoicesPage() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (!user.customerProfile) redirect("/admin");

  const [invoices, deposits] = await Promise.all([
    prisma.invoice.findMany({
      where: { customerId: user.customerProfile.id },
      orderBy: { issueDate: "desc" },
      include: { booking: { select: { bookingNumber: true } } },
    }),
    prisma.securityDeposit.findMany({
      where: { customerId: user.customerProfile.id },
      include: { booking: { select: { bookingNumber: true } } },
    }),
  ]);

  return (
    <PortalShell user={user} activePath="/portal/invoices">
      <div className="border-b border-[#CBD5E1] pb-4">
        <p className="font-mono text-xs uppercase text-[#0F2A47]">
          Billing &amp; Razorpay Test Mode
        </p>
        <h1 className="text-2xl font-bold text-[#050A12]">Invoices &amp; Deposits</h1>
      </div>
      <PortalInvoicesClient
        invoices={invoices.map((i) => ({
          id: i.id,
          invoiceNumber: i.invoiceNumber,
          status: i.status,
          dueDate: i.dueDate.toISOString().slice(0, 10),
          totalAmount: i.totalAmount,
          paidAmount: i.paidAmount,
          bookingNumber: i.booking.bookingNumber,
        }))}
        deposits={deposits.map((d) => ({
          id: d.id,
          bookingNumber: d.booking.bookingNumber,
          amountHeld: d.amountHeld,
          amountRefunded: d.amountRefunded,
          status: d.status,
        }))}
      />
    </PortalShell>
  );
}

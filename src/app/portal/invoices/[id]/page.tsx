import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { siteConfig } from "@/lib/site-config";
import { formatInr } from "@/lib/pricing";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSession();
  if (!user) redirect("/login");

  const { id } = await params;
  const invoice = await prisma.invoice.findFirst({
    where: {
      id,
      ...(user.customerProfile ? { customerId: user.customerProfile.id } : {}),
    },
    include: {
      lineItems: true,
      customer: { include: { user: { select: { name: true, email: true, phone: true } } } },
      booking: { include: { site: true } },
    },
  });

  if (!invoice) notFound();

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-10 px-4 text-[#171A1F]">
      <div className="mx-auto max-w-3xl border border-[#CBD5E1] bg-white p-8 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#CBD5E1] pb-6">
          <div>
            <p className="font-mono text-xs uppercase text-[#5B616B]">Tax Invoice</p>
            <h1 className="mt-1 text-2xl font-bold">{siteConfig.companyName}</h1>
            {siteConfig.address && (
              <p className="text-xs text-[#5B616B]">{siteConfig.address}</p>
            )}
            {siteConfig.gstin && (
              <p className="mt-1 font-mono text-xs font-semibold">
                GSTIN: {siteConfig.gstin}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="font-mono text-lg font-bold">{invoice.invoiceNumber}</p>
            <p className="font-mono text-xs text-[#5B616B]">
              Booking: {invoice.booking.bookingNumber}
            </p>
            <p className="mt-1 inline-block border border-[#CBD5E1] px-2 py-0.5 font-mono text-xs font-semibold">
              {invoice.status}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
          <div>
            <p className="font-mono uppercase text-[#5B616B]">Billed To</p>
            <p className="mt-1 font-bold text-sm">{invoice.customer.companyName}</p>
            <p>{invoice.customer.billingAddress}</p>
            {invoice.customer.gstin && (
              <p className="font-mono mt-1">Customer GSTIN: {invoice.customer.gstin}</p>
            )}
          </div>
          <div className="sm:text-right">
            <p className="font-mono uppercase text-[#5B616B]">Site &amp; Dates</p>
            <p className="mt-1 font-semibold">{invoice.booking.site.name}</p>
            <p>{invoice.booking.site.address}</p>
            <p className="font-mono mt-1">
              Issued: {invoice.issueDate.toISOString().slice(0, 10)} · Due:{" "}
              {invoice.dueDate.toISOString().slice(0, 10)}
            </p>
          </div>
        </div>

        <table className="mt-8 w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-y border-[#CBD5E1] bg-[#F8FAFC] font-mono uppercase text-[#475569]">
              <th className="py-2.5 px-2">Description</th>
              <th className="py-2.5 px-2 text-right">Qty</th>
              <th className="py-2.5 px-2 text-right">Unit Price</th>
              <th className="py-2.5 px-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6]">
            {invoice.lineItems.map((li) => (
              <tr key={li.id}>
                <td className="py-2.5 px-2">{li.description}</td>
                <td className="py-2.5 px-2 text-right font-mono">{li.quantity}</td>
                <td className="py-2.5 px-2 text-right font-mono">{formatInr(li.unitPrice)}</td>
                <td className="py-2.5 px-2 text-right font-mono font-semibold">
                  {formatInr(li.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 flex justify-end">
          <div className="w-64 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#5B616B]">Subtotal</span>
              <span className="font-mono">{formatInr(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B616B]">GST (18%)</span>
              <span className="font-mono">{formatInr(invoice.gstAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-[#CBD5E1] pt-2 text-sm font-bold">
              <span>Total</span>
              <span className="font-mono">{formatInr(invoice.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Paid</span>
              <span className="font-mono">{formatInr(invoice.paidAmount)}</span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-[#CBD5E1] pt-5 print:hidden">
          <Link href="/portal/invoices" className="text-xs font-semibold text-[#0F2A47] underline">
            ← Back to Invoices
          </Link>
          <PrintButton />
        </div>
      </div>
    </main>
  );
}

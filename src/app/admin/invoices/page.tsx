"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  status: string;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  customer: { companyName: string };
  booking: { bookingNumber: string };
}

interface DepositRow {
  id: string;
  amountHeld: number;
  amountRefunded: number;
  status: string;
  customer: { companyName: string };
  booking: { bookingNumber: string };
}

export default function AdminInvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [deposits, setDeposits] = useState<DepositRow[]>([]);
  const [bookings, setBookings] = useState<
    { id: string; bookingNumber: string; monthlyRate: number }[]
  >([]);
  const [bookingId, setBookingId] = useState("");
  const [subtotal, setSubtotal] = useState(10100);
  const [dueDate, setDueDate] = useState("2027-01-15");

  async function load() {
    const res = await fetch("/api/admin/invoices");
    if (res.ok) {
      const data = await res.json();
      setInvoices(data.invoices);
      setDeposits(data.deposits);
      setBookings(data.bookings);
      if (!bookingId && data.bookings[0]) {
        setBookingId(data.bookings[0].id);
        setSubtotal(data.bookings[0].monthlyRate);
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function issueInvoice(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, subtotal, dueDate }),
    });
    if (res.ok) load();
  }

  async function updateInvoiceStatus(id: string, status: string) {
    await fetch("/api/admin/invoices", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_INVOICE", id, status }),
    });
    load();
  }

  async function refundDeposit(d: DepositRow) {
    const remaining = Math.max(0, d.amountHeld - d.amountRefunded);
    if (remaining <= 0) return;
    await fetch("/api/admin/refunds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        depositId: d.id,
        amountInr: remaining,
        reason: "Full deposit refund via Admin Ops",
      }),
    });
    load();
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-6 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between border-b border-[#CBD5E1] pb-4">
          <div>
            <p className="font-mono text-xs uppercase text-[#0F2A47]">Billing</p>
            <h1 className="text-2xl font-bold text-[#050A12]">Invoices &amp; Deposits</h1>
          </div>
          <Link
            href="/admin"
            className="border border-[#050A12] bg-white px-3 py-1.5 text-xs font-semibold"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <form
          onSubmit={issueInvoice}
          className="grid grid-cols-1 gap-3 border border-[#CBD5E1] bg-white p-5 sm:grid-cols-4 text-xs"
        >
          <select
            value={bookingId}
            onChange={(e) => setBookingId(e.target.value)}
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2"
          >
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.bookingNumber}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={subtotal}
            onChange={(e) => setSubtotal(Number(e.target.value))}
            placeholder="Subtotal (excl. GST)"
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2 font-mono"
          />
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2 font-mono"
          />
          <button
            type="submit"
            className="bg-[#0F2A47] px-3 py-2 font-semibold text-white hover:brightness-95"
          >
            Issue GST Invoice
          </button>
        </form>

        <div className="overflow-x-auto border border-[#CBD5E1] bg-white">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#CBD5E1] bg-[#F8FAFC] font-mono uppercase text-[#475569]">
                <th className="p-3">Invoice #</th>
                <th className="p-3">Customer / Booking</th>
                <th className="p-3">Total (incl. GST)</th>
                <th className="p-3">Due Date</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="p-3 font-mono font-bold">{inv.invoiceNumber}</td>
                  <td className="p-3">
                    {inv.customer.companyName} ({inv.booking.bookingNumber})
                  </td>
                  <td className="p-3 font-mono">₹{inv.totalAmount.toLocaleString("en-IN")}</td>
                  <td className="p-3 font-mono">{inv.dueDate.slice(0, 10)}</td>
                  <td className="p-3">
                    <select
                      value={inv.status}
                      onChange={(e) => updateInvoiceStatus(inv.id, e.target.value)}
                      className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 font-mono"
                    >
                      {["DRAFT", "ISSUED", "PARTIAL", "PAID", "OVERDUE", "VOID"].map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border border-[#CBD5E1] bg-white p-5">
          <h2 className="text-base font-bold text-[#050A12]">Security Deposits</h2>
          <div className="mt-3 divide-y divide-[#EFECE6] text-xs">
            {deposits.map((d) => (
              <div key={d.id} className="flex items-center justify-between py-2.5">
                <div>
                  <span className="font-mono font-bold">{d.booking.bookingNumber}</span> ·{" "}
                  {d.customer.companyName} — Held: ₹{d.amountHeld.toLocaleString("en-IN")}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono">{d.status}</span>
                  {d.status === "HELD" && (
                    <button
                      type="button"
                      onClick={() => refundDeposit(d)}
                      className="border border-[#050A12] px-2.5 py-1 font-semibold hover:bg-[#050A12] hover:text-white"
                    >
                      Mark Refunded
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

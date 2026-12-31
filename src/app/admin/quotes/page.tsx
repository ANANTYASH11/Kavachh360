"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface QuoteRow {
  id: string;
  quoteNumber: string;
  status: string;
  subtotalMonthly: number;
  gstAmount: number;
  totalFirstMonth: number;
  depositAmount: number;
  lead: { name: string; companyName: string | null } | null;
  customer: { companyName: string } | null;
}

export default function AdminQuotesPage() {
  const [quotes, setQuotes] = useState<QuoteRow[]>([]);
  const [subtotalMonthly, setSubtotalMonthly] = useState(10000);
  const [setupFee, setSetupFee] = useState(2500);
  const [depositAmount, setDepositAmount] = useState(15000);
  const [notes, setNotes] = useState("");

  async function load() {
    const res = await fetch("/api/admin/quotes");
    if (res.ok) {
      const data = await res.json();
      setQuotes(data.quotes);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/quotes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subtotalMonthly, setupFee, depositAmount, notes }),
    });
    if (res.ok) {
      setNotes("");
      load();
    }
  }

  async function updateStatus(id: string, status: string) {
    await fetch("/api/admin/quotes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    load();
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-6 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between border-b border-[#CBD5E1] pb-4">
          <div>
            <p className="font-mono text-xs uppercase text-[#0F2A47]">Proposals</p>
            <h1 className="text-2xl font-bold text-[#050A12]">Quotes</h1>
          </div>
          <Link
            href="/admin"
            className="border border-[#050A12] bg-white px-3 py-1.5 text-xs font-semibold"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <form
          onSubmit={handleCreate}
          className="mt-6 grid grid-cols-1 gap-3 border border-[#CBD5E1] bg-white p-5 sm:grid-cols-5 text-xs"
        >
          <div>
            <label className="block font-medium">Monthly Subtotal (INR)</label>
            <input
              type="number"
              value={subtotalMonthly}
              onChange={(e) => setSubtotalMonthly(Number(e.target.value))}
              className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block font-medium">Setup Fee (INR)</label>
            <input
              type="number"
              value={setupFee}
              onChange={(e) => setSetupFee(Number(e.target.value))}
              className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block font-medium">Deposit (INR)</label>
            <input
              type="number"
              value={depositAmount}
              onChange={(e) => setDepositAmount(Number(e.target.value))}
              className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block font-medium">Notes</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Site ref..."
              className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full bg-[#0F2A47] py-2 font-semibold text-white hover:brightness-95"
            >
              Create Draft Quote
            </button>
          </div>
        </form>

        <div className="mt-6 overflow-x-auto border border-[#CBD5E1] bg-white">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#CBD5E1] bg-[#F8FAFC] font-mono uppercase text-[#475569]">
                <th className="p-3">Quote #</th>
                <th className="p-3">Client</th>
                <th className="p-3">Monthly + GST</th>
                <th className="p-3">First Month Total</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {quotes.map((q) => (
                <tr key={q.id}>
                  <td className="p-3 font-mono font-bold">{q.quoteNumber}</td>
                  <td className="p-3">
                    {q.customer?.companyName ?? q.lead?.companyName ?? q.lead?.name ?? "Direct"}
                  </td>
                  <td className="p-3 font-mono">
                    ₹{(q.subtotalMonthly + q.gstAmount).toLocaleString("en-IN")}
                  </td>
                  <td className="p-3 font-mono font-semibold">
                    ₹{q.totalFirstMonth.toLocaleString("en-IN")}
                  </td>
                  <td className="p-3">
                    <select
                      value={q.status}
                      onChange={(e) => updateStatus(q.id, e.target.value)}
                      className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 font-mono"
                    >
                      {["DRAFT", "SENT", "ACCEPTED", "REJECTED", "EXPIRED"].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

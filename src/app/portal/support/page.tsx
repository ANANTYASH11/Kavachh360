"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface TicketRow {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  createdAt: string;
  site: { name: string } | null;
}

export default function PortalSupportPage() {
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [sites, setSites] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState({
    siteId: "",
    subject: "",
    description: "",
    priority: "MEDIUM",
  });
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/portal/support");
    if (res.ok) {
      const data = await res.json();
      setTickets(data.tickets);
      setSites(data.sites);
      if (!form.siteId && data.sites[0]) {
        setForm((f) => ({ ...f, siteId: data.sites[0].id }));
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function submitTicket(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/portal/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not create ticket.");
      return;
    }
    setForm((f) => ({ ...f, subject: "", description: "" }));
    load();
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-6 sm:p-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between border-b border-[#CBD5E1] pb-4">
          <div>
            <p className="font-mono text-xs uppercase text-[#0F2A47]">Field Support</p>
            <h1 className="text-2xl font-bold text-[#050A12]">Support Tickets</h1>
          </div>
          <Link
            href="/portal"
            className="border border-[#050A12] bg-white px-3 py-1.5 text-xs font-semibold"
          >
            ← Portal Overview
          </Link>
        </div>

        <form
          onSubmit={submitTicket}
          className="mt-6 space-y-3 border border-[#CBD5E1] bg-white p-5 text-xs"
        >
          <h2 className="text-sm font-bold text-[#050A12]">Raise a Support Ticket</h2>
          {error && <p className="text-red-700">{error}</p>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={form.siteId}
              onChange={(e) => setForm({ ...form, siteId: e.target.value })}
              className="border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2"
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Subject (e.g. Camera angle adjustment)"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2"
            />
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2 font-mono"
            >
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="URGENT">URGENT</option>
            </select>
          </div>
          <textarea
            rows={3}
            required
            placeholder="Describe the issue or site change..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2"
          />
          <button
            type="submit"
            className="bg-[#0F2A47] px-5 py-2 font-semibold text-white hover:brightness-95"
          >
            Submit Ticket
          </button>
        </form>

        <div className="mt-6 space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="border border-[#CBD5E1] bg-white p-5">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="font-bold text-[#0F2A47]">
                  {t.ticketNumber} · {t.priority}
                </span>
                <span>{t.status}</span>
              </div>
              <h3 className="mt-2 text-base font-bold text-[#050A12]">{t.subject}</h3>
              <p className="mt-1 text-xs text-[#475569]">{t.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

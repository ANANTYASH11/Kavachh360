"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface VisitRow {
  id: string;
  visitType: string;
  status: string;
  scheduledAt: string;
  notes: string | null;
  site: { name: string; city: string };
  technician: { name: string };
  booking: { bookingNumber: string };
}

export default function AdminVisitsPage() {
  const [visits, setVisits] = useState<VisitRow[]>([]);
  const [technicians, setTechnicians] = useState<{ id: string; name: string }[]>([]);
  const [bookings, setBookings] = useState<
    { id: string; bookingNumber: string; siteId: string; site: { name: string } }[]
  >([]);
  const [form, setForm] = useState({
    bookingId: "",
    siteId: "",
    technicianId: "",
    visitType: "INSTALLATION",
    scheduledAt: "2027-01-05T10:00",
    notes: "",
  });

  async function load() {
    const res = await fetch("/api/admin/visits");
    if (res.ok) {
      const data = await res.json();
      setVisits(data.visits);
      setTechnicians(data.technicians);
      setBookings(data.bookings);
      if (!form.bookingId && data.bookings[0]) {
        setForm((f) => ({
          ...f,
          bookingId: data.bookings[0].id,
          siteId: data.bookings[0].siteId,
          technicianId: data.technicians[0]?.id ?? "",
        }));
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function scheduleVisit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setForm((f) => ({ ...f, notes: "" }));
      load();
    }
  }

  async function updateStatus(id: string, status: string) {
    await fetch("/api/admin/visits", {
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
            <p className="font-mono text-xs uppercase text-[#0F2A47]">Field Operations</p>
            <h1 className="text-2xl font-bold text-[#050A12]">Technician Visits</h1>
          </div>
          <Link
            href="/admin"
            className="border border-[#050A12] bg-white px-3 py-1.5 text-xs font-semibold"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <form
          onSubmit={scheduleVisit}
          className="mt-6 grid grid-cols-1 gap-3 border border-[#CBD5E1] bg-white p-5 sm:grid-cols-5 text-xs"
        >
          <select
            value={form.bookingId}
            onChange={(e) => {
              const b = bookings.find((x) => x.id === e.target.value);
              setForm({ ...form, bookingId: e.target.value, siteId: b?.siteId ?? "" });
            }}
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2"
          >
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.bookingNumber} · {b.site.name}
              </option>
            ))}
          </select>
          <select
            value={form.technicianId}
            onChange={(e) => setForm({ ...form, technicianId: e.target.value })}
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2"
          >
            {technicians.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={form.visitType}
            onChange={(e) => setForm({ ...form, visitType: e.target.value })}
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2 font-mono"
          >
            {["SITE_SURVEY", "INSTALLATION", "MAINTENANCE", "PICKUP"].map((vt) => (
              <option key={vt} value={vt}>
                {vt}
              </option>
            ))}
          </select>
          <input
            type="datetime-local"
            value={form.scheduledAt}
            onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2 font-mono"
          />
          <button
            type="submit"
            className="bg-[#0F2A47] px-3 py-2 font-semibold text-white hover:brightness-95"
          >
            Schedule Visit
          </button>
        </form>

        <div className="mt-6 overflow-x-auto border border-[#CBD5E1] bg-white">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#CBD5E1] bg-[#F8FAFC] font-mono uppercase text-[#475569]">
                <th className="p-3">Scheduled</th>
                <th className="p-3">Booking / Site</th>
                <th className="p-3">Technician</th>
                <th className="p-3">Type</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {visits.map((v) => (
                <tr key={v.id}>
                  <td className="p-3 font-mono">
                    {new Date(v.scheduledAt).toLocaleString("en-IN")}
                  </td>
                  <td className="p-3">
                    <span className="font-mono font-semibold">{v.booking.bookingNumber}</span> ·{" "}
                    {v.site.name}
                  </td>
                  <td className="p-3">{v.technician.name}</td>
                  <td className="p-3 font-mono">{v.visitType}</td>
                  <td className="p-3">
                    <select
                      value={v.status}
                      onChange={(e) => updateStatus(v.id, e.target.value)}
                      className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 font-mono"
                    >
                      {["SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"].map((st) => (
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
      </div>
    </div>
  );
}

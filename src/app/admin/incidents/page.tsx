"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface IncidentRow {
  id: string;
  type: string;
  status: string;
  description: string;
  estimatedCost: number;
  reportedAt: string;
  equipmentItem: { serialNumber: string; assetTag: string; model: { name: string } };
  site: { name: string } | null;
  reportedBy: { name: string };
}

export default function AdminIncidentsPage() {
  const [incidents, setIncidents] = useState<IncidentRow[]>([]);
  const [items, setItems] = useState<
    { id: string; serialNumber: string; assetTag: string }[]
  >([]);
  const [form, setForm] = useState({
    equipmentItemId: "",
    type: "DAMAGE",
    description: "",
    estimatedCost: 0,
  });

  async function load() {
    const res = await fetch("/api/admin/incidents");
    if (res.ok) {
      const data = await res.json();
      setIncidents(data.incidents);
      setItems(data.items);
      if (!form.equipmentItemId && data.items[0]) {
        setForm((f) => ({ ...f, equipmentItemId: data.items[0].id }));
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function reportIncident(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setForm((f) => ({ ...f, description: "", estimatedCost: 0 }));
      load();
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-6 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between border-b border-[#CBD5E1] pb-4">
          <div>
            <p className="font-mono text-xs uppercase text-[#0F2A47]">Risk &amp; Claims</p>
            <h1 className="text-2xl font-bold text-[#050A12]">Damage &amp; Theft Reports</h1>
          </div>
          <Link
            href="/admin"
            className="border border-[#050A12] bg-white px-3 py-1.5 text-xs font-semibold"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <form
          onSubmit={reportIncident}
          className="mt-6 grid grid-cols-1 gap-3 border border-[#CBD5E1] bg-white p-5 sm:grid-cols-5 text-xs"
        >
          <select
            value={form.equipmentItemId}
            onChange={(e) => setForm({ ...form, equipmentItemId: e.target.value })}
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2 font-mono"
          >
            {items.map((it) => (
              <option key={it.id} value={it.id}>
                {it.assetTag} · {it.serialNumber}
              </option>
            ))}
          </select>
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2 font-mono"
          >
            <option value="DAMAGE">DAMAGE</option>
            <option value="THEFT">THEFT</option>
            <option value="MALFUNCTION">MALFUNCTION</option>
          </select>
          <input
            required
            placeholder="Incident description..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="sm:col-span-2 border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2"
          />
          <button
            type="submit"
            className="bg-[#0F2A47] px-3 py-2 font-semibold text-white hover:brightness-95"
          >
            Log Incident
          </button>
        </form>

        <div className="mt-6 space-y-3">
          {incidents.map((inc) => (
            <div key={inc.id} className="border border-[#CBD5E1] bg-white p-5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-[#0F2A47]">
                  {inc.type} · {inc.equipmentItem.assetTag} ({inc.equipmentItem.serialNumber})
                </span>
                <span className="font-mono">{inc.status}</span>
              </div>
              <p className="mt-2 text-sm text-[#050A12]">{inc.description}</p>
              <p className="mt-1 font-mono text-[#475569]">
                Site: {inc.site?.name ?? "Yard"} · Reported by {inc.reportedBy.name}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

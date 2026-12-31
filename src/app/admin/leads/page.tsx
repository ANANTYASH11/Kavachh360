"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface LeadRow {
  id: string;
  name: string;
  phone: string;
  companyName: string | null;
  siteType: string;
  city: string;
  areaSqFt: number;
  estimatedMonthly: number;
  status: string;
  priority: string;
  source: string;
}

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<LeadRow[]>([]);

  async function load() {
    const res = await fetch("/api/admin/leads");
    if (res.ok) {
      const data = await res.json();
      setLeads(data.leads);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function updateLead(id: string, patch: { status?: string; priority?: string }) {
    await fetch("/api/admin/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    load();
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-6 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between border-b border-[#CBD5E1] pb-4">
          <div>
            <p className="font-mono text-xs uppercase text-[#0F2A47]">Sales Pipeline</p>
            <h1 className="text-2xl font-bold text-[#050A12]">Leads</h1>
          </div>
          <Link
            href="/admin"
            className="border border-[#050A12] bg-white px-3 py-1.5 text-xs font-semibold"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <div className="mt-6 overflow-x-auto border border-[#CBD5E1] bg-white">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#CBD5E1] bg-[#F8FAFC] font-mono uppercase text-[#475569]">
                <th className="p-3">Lead</th>
                <th className="p-3">Site</th>
                <th className="p-3">Est. Monthly</th>
                <th className="p-3">Source</th>
                <th className="p-3">Priority</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {leads.map((lead) => (
                <tr key={lead.id}>
                  <td className="p-3">
                    <p className="font-bold text-[#050A12]">{lead.name}</p>
                    <p className="font-mono text-[#475569]">
                      {lead.phone} {lead.companyName ? `· ${lead.companyName}` : ""}
                    </p>
                  </td>
                  <td className="p-3">
                    {lead.siteType} ({lead.city}, {lead.areaSqFt.toLocaleString("en-IN")} sq ft)
                  </td>
                  <td className="p-3 font-mono font-semibold">
                    ₹{lead.estimatedMonthly.toLocaleString("en-IN")}
                  </td>
                  <td className="p-3 font-mono">{lead.source}</td>
                  <td className="p-3">
                    <select
                      value={lead.priority}
                      onChange={(e) => updateLead(lead.id, { priority: e.target.value })}
                      className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 font-mono"
                    >
                      {["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3">
                    <select
                      value={lead.status}
                      onChange={(e) => updateLead(lead.id, { status: e.target.value })}
                      className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 font-mono"
                    >
                      {["NEW", "CONTACTED", "QUOTED", "CONVERTED", "LOST"].map((s) => (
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

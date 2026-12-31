"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface InventoryItem {
  id: string;
  serialNumber: string;
  assetTag: string;
  condition: string;
  status: string;
  warehouseLocation: string;
  model: { name: string; sku: string };
  currentSite: { name: string } | null;
}

interface ModelRow {
  id: string;
  name: string;
  sku: string;
}

export default function AdminInventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [models, setModels] = useState<ModelRow[]>([]);
  const [form, setForm] = useState({
    modelId: "",
    serialNumber: "",
    assetTag: "",
    warehouseLocation: "Peenya Main Yard",
  });
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/inventory");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items);
      setModels(data.models);
      if (!form.modelId && data.models[0]) {
        setForm((f) => ({ ...f, modelId: data.models[0].id }));
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to add unit.");
      return;
    }
    setForm((f) => ({ ...f, serialNumber: "", assetTag: "" }));
    load();
  }

  async function updateStatus(id: string, status: string) {
    await fetch("/api/admin/inventory", {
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
            <p className="font-mono text-xs uppercase text-[#0F2A47]">Serialized Fleet</p>
            <h1 className="text-2xl font-bold text-[#050A12]">Equipment Inventory</h1>
          </div>
          <Link
            href="/admin"
            className="border border-[#050A12] bg-white px-3 py-1.5 text-xs font-semibold"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <div className="mt-6 border border-[#CBD5E1] bg-white p-5">
          <h2 className="text-sm font-bold text-[#050A12]">Register New Serialized Unit</h2>
          {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
          <form onSubmit={handleAdd} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-5 text-xs">
            <select
              value={form.modelId}
              onChange={(e) => setForm({ ...form, modelId: e.target.value })}
              className="border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Serial Number (e.g. SN-BLT-009)"
              value={form.serialNumber}
              onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
              className="border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2 font-mono"
            />
            <input
              required
              placeholder="Asset Tag (e.g. CW-A109)"
              value={form.assetTag}
              onChange={(e) => setForm({ ...form, assetTag: e.target.value })}
              className="border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2 font-mono"
            />
            <input
              required
              placeholder="Location"
              value={form.warehouseLocation}
              onChange={(e) => setForm({ ...form, warehouseLocation: e.target.value })}
              className="border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2"
            />
            <button
              type="submit"
              className="bg-[#0F2A47] px-4 py-2 font-semibold text-white hover:brightness-95"
            >
              Add Unit
            </button>
          </form>
        </div>

        <div className="mt-6 overflow-x-auto border border-[#CBD5E1] bg-white">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#CBD5E1] bg-[#F8FAFC] font-mono uppercase text-[#475569]">
                <th className="p-3">Asset Tag</th>
                <th className="p-3">Serial #</th>
                <th className="p-3">Model</th>
                <th className="p-3">Location / Site</th>
                <th className="p-3">Condition</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="p-3 font-mono font-semibold">{item.assetTag}</td>
                  <td className="p-3 font-mono">{item.serialNumber}</td>
                  <td className="p-3">{item.model.name}</td>
                  <td className="p-3">
                    {item.currentSite?.name ?? item.warehouseLocation}
                  </td>
                  <td className="p-3 font-mono">{item.condition}</td>
                  <td className="p-3">
                    <select
                      value={item.status}
                      onChange={(e) => updateStatus(item.id, e.target.value)}
                      className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 font-mono"
                    >
                      {[
                        "AVAILABLE",
                        "RESERVED",
                        "DEPLOYED",
                        "MAINTENANCE",
                        "DAMAGED",
                        "LOST",
                        "RETIRED",
                      ].map((st) => (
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

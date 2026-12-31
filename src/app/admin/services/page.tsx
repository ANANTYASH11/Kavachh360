"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

interface ServiceRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortDesc: string;
  baseMonthlyRate: number;
  setupFee: number;
  modelUrl?: string | null;
  isActive: boolean;
}

export default function AdminServicesPage() {
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    slug: "",
    name: "",
    category: "CCTV",
    shortDesc: "",
    description: "",
    unitLabel: "unit / month",
    baseMonthlyRate: 2000,
    setupFee: 500,
    modelUrl: "",
    cameraFovDeg: "",
    cameraRangeMeters: "",
  });

  async function load() {
    const res = await fetch("/api/admin/services");
    if (res.ok) {
      const data = await res.json();
      setServices(data.services);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        cameraFovDeg: form.cameraFovDeg ? Number(form.cameraFovDeg) : null,
        cameraRangeMeters: form.cameraRangeMeters ? Number(form.cameraRangeMeters) : null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to add service.");
      return;
    }
    setForm({
      slug: "",
      name: "",
      category: "CCTV",
      shortDesc: "",
      description: "",
      unitLabel: "unit / month",
      baseMonthlyRate: 2000,
      setupFee: 500,
      modelUrl: "",
      cameraFovDeg: "",
      cameraRangeMeters: "",
    });
    load();
  }

  async function updateModelUrl(svc: ServiceRow, modelUrl: string) {
    await fetch("/api/admin/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: svc.id, modelUrl: modelUrl || null }),
    });
    load();
  }

  async function toggleActive(svc: ServiceRow) {
    await fetch("/api/admin/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: svc.id, isActive: !svc.isActive }),
    });
    load();
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-6 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between border-b border-[#CBD5E1] pb-4">
          <div>
            <p className="font-mono text-xs uppercase text-[#0F2A47]">No-Code Catalog</p>
            <h1 className="text-2xl font-bold text-[#050A12]">Services Manager</h1>
          </div>
          <Link
            href="/admin"
            className="border border-[#050A12] bg-white px-3 py-1.5 text-xs font-semibold"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 border border-[#CBD5E1] bg-white p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#050A12]">
              <Plus className="h-4 w-4 text-[#0F2A47]" /> Add New Service
            </h2>
            {error && (
              <div className="mt-3 border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
                {error}
              </div>
            )}
            <form onSubmit={handleCreate} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-medium">Service Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium">URL Slug *</label>
                  <input
                    required
                    placeholder="anpr-gate-camera"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2"
                  >
                    <option value="CCTV">CCTV</option>
                    <option value="CONNECTIVITY">CONNECTIVITY</option>
                    <option value="SOLAR_POLE">SOLAR_POLE</option>
                    <option value="ALARM">ALARM</option>
                    <option value="ACCESS_CONTROL">ACCESS_CONTROL</option>
                    <option value="SERVICE">SERVICE</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium">Monthly Rate (INR)</label>
                  <input
                    type="number"
                    required
                    value={form.baseMonthlyRate}
                    onChange={(e) =>
                      setForm({ ...form, baseMonthlyRate: Number(e.target.value) })
                    }
                    className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium">Setup Fee (INR)</label>
                  <input
                    type="number"
                    required
                    value={form.setupFee}
                    onChange={(e) =>
                      setForm({ ...form, setupFee: Number(e.target.value) })
                    }
                    className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium">Short Summary *</label>
                <input
                  required
                  value={form.shortDesc}
                  onChange={(e) => setForm({ ...form, shortDesc: e.target.value })}
                  className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium">Full Description *</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium">3D FOV (deg, optional)</label>
                  <input
                    type="number"
                    value={form.cameraFovDeg}
                    onChange={(e) => setForm({ ...form, cameraFovDeg: e.target.value })}
                    className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium">3D Range (m, optional)</label>
                  <input
                    type="number"
                    value={form.cameraRangeMeters}
                    onChange={(e) =>
                      setForm({ ...form, cameraRangeMeters: e.target.value })
                    }
                    className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium">3D modelUrl (GLB path or procedural:// key)</label>
                <input
                  placeholder="procedural://bullet-camera or /models/my-unit.glb"
                  value={form.modelUrl}
                  onChange={(e) => setForm({ ...form, modelUrl: e.target.value })}
                  className="mt-1 w-full border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#0F2A47] py-2.5 font-semibold text-white hover:brightness-95"
              >
                Publish Service
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 border border-[#CBD5E1] bg-white p-6">
            <h2 className="text-base font-bold text-[#050A12]">
              Active &amp; Archived Services ({services.length})
            </h2>
            <div className="mt-4 divide-y divide-[#EFECE6]">
              {services.map((s) => (
                <div key={s.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#050A12]">{s.name}</p>
                    <p className="font-mono text-xs text-[#475569]">
                      /{s.slug} · ₹{s.baseMonthlyRate}/mo · Setup ₹{s.setupFee}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[#475569]">modelUrl:</span>
                      <input
                        defaultValue={s.modelUrl ?? ""}
                        onBlur={(e) => {
                          if (e.target.value !== (s.modelUrl ?? "")) {
                            updateModelUrl(s, e.target.value);
                          }
                        }}
                        placeholder="procedural://..."
                        className="w-full max-w-xs border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 font-mono text-[11px]"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleActive(s)}
                    className={`border px-3 py-1 font-mono text-xs ${
                      s.isActive
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-[#CBD5E1] bg-[#F8FAFC] text-[#475569]"
                    }`}
                  >
                    {s.isActive ? "ACTIVE" : "HIDDEN"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

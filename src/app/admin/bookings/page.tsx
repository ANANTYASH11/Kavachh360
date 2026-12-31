"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface BookingRow {
  id: string;
  bookingNumber: string;
  status: string;
  startDate: string;
  endDate: string;
  monthlyRate: number;
  depositAmount: number;
  customer: { id: string; companyName: string };
  site: { id: string; name: string; city: string };
  equipmentAllocations: {
    id: string;
    returnedAt: string | null;
    equipmentItem: {
      id: string;
      serialNumber: string;
      assetTag: string;
      model: { name: string };
    };
  }[];
}

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [customers, setCustomers] = useState<{ id: string; companyName: string }[]>([]);
  const [sites, setSites] = useState<{ id: string; customerId: string; name: string }[]>([]);
  const [availableItems, setAvailableItems] = useState<
    { id: string; serialNumber: string; assetTag: string; model: { name: string } }[]
  >([]);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [selectedAssign, setSelectedAssign] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    customerId: "",
    siteId: "",
    startDate: "2027-01-01",
    endDate: "2027-04-01",
    monthlyRate: 10000,
    depositAmount: 15000,
  });

  async function load() {
    const res = await fetch("/api/admin/bookings");
    if (res.ok) {
      const data = await res.json();
      setBookings(data.bookings);
      setCustomers(data.customers);
      setSites(data.sites);
      setAvailableItems(data.availableItems);
      if (!form.customerId && data.customers[0]) {
        const firstCust = data.customers[0].id;
        const firstSite = data.sites.find((s: { customerId: string }) => s.customerId === firstCust);
        setForm((f) => ({
          ...f,
          customerId: firstCust,
          siteId: firstSite?.id ?? "",
        }));
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createBooking(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) load();
  }

  async function assignEquipment(bookingId: string) {
    setAssignError(null);
    const equipmentItemId = selectedAssign[bookingId] || availableItems[0]?.id;
    if (!equipmentItemId) return;

    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ASSIGN_EQUIPMENT",
        bookingId,
        equipmentItemId,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAssignError(data.error || "Assignment failed.");
      return;
    }
    load();
  }

  async function returnEquipment(allocationId: string) {
    await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "RETURN_EQUIPMENT", allocationId }),
    });
    load();
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-6 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between border-b border-[#CBD5E1] pb-4">
          <div>
            <p className="font-mono text-xs uppercase text-[#0F2A47]">
              Overlap-Protected Allocations
            </p>
            <h1 className="text-2xl font-bold text-[#050A12]">Bookings &amp; Dispatch</h1>
          </div>
          <Link
            href="/admin"
            className="border border-[#050A12] bg-white px-3 py-1.5 text-xs font-semibold"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <form
          onSubmit={createBooking}
          className="mt-6 grid grid-cols-1 gap-3 border border-[#CBD5E1] bg-white p-5 sm:grid-cols-6 text-xs"
        >
          <select
            value={form.customerId}
            onChange={(e) => {
              const cid = e.target.value;
              const s = sites.find((x) => x.customerId === cid);
              setForm({ ...form, customerId: cid, siteId: s?.id ?? "" });
            }}
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2"
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.companyName}
              </option>
            ))}
          </select>
          <select
            value={form.siteId}
            onChange={(e) => setForm({ ...form, siteId: e.target.value })}
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2"
          >
            {sites
              .filter((s) => s.customerId === form.customerId)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
          <input
            type="date"
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2 font-mono"
          />
          <input
            type="date"
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2 font-mono"
          />
          <input
            type="number"
            value={form.monthlyRate}
            onChange={(e) => setForm({ ...form, monthlyRate: Number(e.target.value) })}
            placeholder="Monthly INR"
            className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-2 font-mono"
          />
          <button
            type="submit"
            className="bg-[#0F2A47] px-3 py-2 font-semibold text-white hover:brightness-95"
          >
            Create Booking
          </button>
        </form>

        {assignError && (
          <div className="mt-4 border border-red-300 bg-red-50 px-4 py-2 text-xs text-red-800">
            {assignError}
          </div>
        )}

        <div className="mt-6 space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="border border-[#CBD5E1] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE6] pb-3">
                <div>
                  <span className="font-mono text-sm font-bold text-[#050A12]">
                    {b.bookingNumber}
                  </span>
                  <span className="ml-3 text-xs text-[#475569]">
                    {b.customer.companyName} · {b.site.name}
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono text-xs">
                  <span>
                    {b.startDate.slice(0, 10)} → {b.endDate.slice(0, 10)}
                  </span>
                  <span className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-0.5 text-[#0F2A47]">
                    {b.status}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 text-xs">
                  <p className="font-mono uppercase text-[#475569]">
                    Assigned Serialized Units ({b.equipmentAllocations.length})
                  </p>
                  {b.equipmentAllocations.map((alloc) => (
                    <div key={alloc.id} className="flex items-center gap-3">
                      <span className="font-mono font-semibold">
                        {alloc.equipmentItem.assetTag} ({alloc.equipmentItem.serialNumber})
                      </span>
                      <span className="text-[#475569]">{alloc.equipmentItem.model.name}</span>
                      {alloc.returnedAt ? (
                        <span className="font-mono text-emerald-700">RETURNED</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => returnEquipment(alloc.id)}
                          className="text-xs underline text-[#0F2A47]"
                        >
                          Mark Returned
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {availableItems.length > 0 && (
                  <div className="flex items-center gap-2 text-xs">
                    <select
                      value={selectedAssign[b.id] ?? availableItems[0]?.id}
                      onChange={(e) =>
                        setSelectedAssign({ ...selectedAssign, [b.id]: e.target.value })
                      }
                      className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1.5 font-mono"
                    >
                      {availableItems.map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.assetTag} · {it.serialNumber}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => assignEquipment(b.id)}
                      className="bg-[#050A12] px-3 py-1.5 font-semibold text-white hover:bg-[#0F2A47]"
                    >
                      Assign Unit
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

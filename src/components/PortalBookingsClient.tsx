"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface PortalBookingItem {
  id: string;
  bookingNumber: string;
  status: string;
  trackingStage: string;
  installationSlot: string;
  startDate: string;
  endDate: string;
  monthlyRate: number;
  siteName: string;
  siteCity: string;
  equipmentCount: number;
  hasReview: boolean;
}

const STAGES = ["BOOKED", "CONFIRMED", "DISPATCHED", "INSTALLED", "ACTIVE", "RETURNED"];

export function PortalBookingsClient({
  bookings,
}: {
  bookings: PortalBookingItem[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [reviewBookingId, setReviewBookingId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  async function requestAction(
    bookingId: string,
    action: "REQUEST_EXTENSION" | "REQUEST_PICKUP" | "SET_INSTALLATION_SLOT",
    installationSlot?: string
  ) {
    setBusyId(bookingId);
    setMessage(null);
    const res = await fetch("/api/portal/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, action, installationSlot }),
    });
    setBusyId(null);
    if (res.ok) {
      setMessage(
        action === "REQUEST_EXTENSION"
          ? "Extension request sent to dispatch (WhatsApp/Email update logged)."
          : action === "REQUEST_PICKUP"
          ? "Return pickup request sent to dispatch (WhatsApp/Email update logged)."
          : `Installation slot updated to ${installationSlot}.`
      );
      router.refresh();
    }
  }

  async function submitReview(e: React.FormEvent, bookingId: string) {
    e.preventDefault();
    setBusyId(bookingId);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, rating, comment }),
    });
    setBusyId(null);
    if (res.ok) {
      setReviewBookingId(null);
      setComment("");
      setMessage("Thank you! Your verified customer review is published.");
      router.refresh();
    }
  }

  return (
    <div className="mt-6 space-y-5">
      {message && (
        <div className="border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs text-emerald-900">
          {message}
        </div>
      )}

      {bookings.map((b) => {
        const activeIdx = Math.max(0, STAGES.indexOf(b.trackingStage));
        return (
          <div key={b.id} className="border border-[#CBD5E1] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE6] pb-3">
              <div>
                <span className="font-mono text-sm font-bold text-[#050A12]">
                  {b.bookingNumber}
                </span>
                <span className="ml-3 text-xs text-[#475569]">{b.siteName}</span>
              </div>
              <span className="border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-xs text-[#0F2A47]">
                {b.status}
              </span>
            </div>

            {/* Order Tracking Timeline */}
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {STAGES.map((stage, idx) => {
                const done = idx <= activeIdx;
                return (
                  <div
                    key={stage}
                    className={`border px-2 py-1.5 text-center font-mono text-[10px] font-semibold ${
                      done
                        ? "border-[#0F2A47] bg-[#0F2A47] text-white"
                        : "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]"
                    }`}
                  >
                    {stage}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="font-mono text-[#475569] space-y-1">
                <p>
                  Period: {b.startDate} → {b.endDate}
                </p>
                <p>
                  Monthly Rate: ₹{b.monthlyRate.toLocaleString("en-IN")} + GST ·{" "}
                  {b.equipmentCount} unit(s) assigned
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <span>Install Slot:</span>
                  <select
                    value={b.installationSlot || "Morning (9 AM - 1 PM)"}
                    disabled={busyId === b.id}
                    onChange={(e) =>
                      requestAction(b.id, "SET_INSTALLATION_SLOT", e.target.value)
                    }
                    className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 text-xs text-[#050A12]"
                  >
                    <option>Morning (9 AM - 1 PM)</option>
                    <option>Afternoon (1 PM - 5 PM)</option>
                    <option>Evening (5 PM - 8 PM)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === b.id}
                  onClick={() => requestAction(b.id, "REQUEST_EXTENSION")}
                  className="border border-[#050A12] px-3 py-1.5 font-semibold hover:bg-[#050A12] hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  Request Extension
                </button>
                <button
                  type="button"
                  disabled={busyId === b.id}
                  onClick={() => requestAction(b.id, "REQUEST_PICKUP")}
                  className="border border-[#CBD5E1] px-3 py-1.5 font-semibold text-[#475569] hover:border-[#050A12] hover:text-[#050A12] disabled:opacity-50 cursor-pointer"
                >
                  Request Return Pickup
                </button>
                {b.status === "COMPLETED" && !b.hasReview && (
                  <button
                    type="button"
                    onClick={() => setReviewBookingId(b.id)}
                    className="bg-[#E0A526] px-3 py-1.5 font-bold text-[#050a12] cursor-pointer"
                  >
                    Leave Verified Review
                  </button>
                )}
              </div>
            </div>

            {reviewBookingId === b.id && (
              <form
                onSubmit={(e) => submitReview(e, b.id)}
                className="border-t border-[#E2E8F0] pt-4 space-y-3"
              >
                <div className="flex items-center gap-3 text-xs">
                  <label className="font-semibold">Rating:</label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="border border-[#CBD5E1] px-2 py-1"
                  >
                    <option value={5}>5 - Excellent</option>
                    <option value={4}>4 - Good</option>
                    <option value={3}>3 - Average</option>
                    <option value={2}>2 - Fair</option>
                    <option value={1}>1 - Poor</option>
                  </select>
                </div>
                <textarea
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how the equipment and field team performed on your site..."
                  rows={2}
                  className="w-full border border-[#CBD5E1] p-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={busyId === b.id}
                  className="bg-[#0F2A47] px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  Publish Review
                </button>
              </form>
            )}
          </div>
        );
      })}
    </div>
  );
}

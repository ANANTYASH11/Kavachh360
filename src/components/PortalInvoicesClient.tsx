"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  status: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  bookingNumber: string;
}

interface DepositItem {
  id: string;
  bookingNumber: string;
  amountHeld: number;
  amountRefunded: number;
  status: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

async function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function PortalInvoicesClient({
  invoices,
  deposits,
}: {
  invoices: InvoiceItem[];
  deposits: DepositItem[];
}) {
  const router = useRouter();
  const [payingId, setPayingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function verifyPayment(payload: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }, invoiceNumber: string, amountInr: number) {
    const verifyRes = await fetch("/api/portal/payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (verifyRes.ok) {
      setStatusMsg(
        `Payment captured for ${invoiceNumber} (₹${amountInr.toLocaleString("en-IN")}).`
      );
      router.refresh();
    } else {
      setStatusMsg("Payment signature verification failed.");
    }
  }

  async function handlePay(invoiceId: string) {
    setPayingId(invoiceId);
    setStatusMsg(null);

    try {
      const orderRes = await fetch("/api/portal/payments/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId }),
      });
      const order = await orderRes.json();
      if (!orderRes.ok) {
        setStatusMsg(order.error || "Could not create payment order.");
        setPayingId(null);
        return;
      }

      if (order.mode === "RAZORPAY") {
        const loaded = await loadRazorpayScript();
        if (loaded && window.Razorpay) {
          const rzp = new window.Razorpay({
            key: order.keyId,
            amount: order.amountPaise,
            currency: "INR",
            name: "Kavachh360",
            description: `Rental Invoice ${order.invoiceNumber}`,
            order_id: order.orderId,
            handler: async (response: {
              razorpay_order_id: string;
              razorpay_payment_id: string;
              razorpay_signature: string;
            }) => {
              await verifyPayment(
                {
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                },
                order.invoiceNumber,
                order.amountInr
              );
            },
          });
          rzp.open();
          setPayingId(null);
          return;
        }
      }

      if (order.mode === "TEST_SIMULATOR" && order.testPaymentId && order.testSignature) {
        await verifyPayment(
          {
            razorpayOrderId: order.orderId,
            razorpayPaymentId: order.testPaymentId,
            razorpaySignature: order.testSignature,
          },
          order.invoiceNumber,
          order.amountInr
        );
      }
    } finally {
      setPayingId(null);
    }
  }

  return (
    <div className="mt-6 space-y-6">
      {statusMsg && (
        <div className="border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs text-emerald-900">
          {statusMsg}
        </div>
      )}

      <div className="overflow-x-auto border border-[#CBD5E1] bg-white">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#CBD5E1] bg-[#F8FAFC] font-mono uppercase text-[#475569]">
              <th className="p-3">Invoice #</th>
              <th className="p-3">Booking</th>
              <th className="p-3">Due Date</th>
              <th className="p-3">Total (incl. GST)</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6]">
            {invoices.map((inv) => {
              const due = inv.totalAmount - inv.paidAmount;
              return (
                <tr key={inv.id}>
                  <td className="p-3 font-mono font-bold">
                    <Link
                      href={`/portal/invoices/${inv.id}`}
                      className="text-[#0F2A47] underline hover:text-[#C2480A]"
                    >
                      {inv.invoiceNumber}
                    </Link>
                  </td>
                  <td className="p-3 font-mono">{inv.bookingNumber}</td>
                  <td className="p-3 font-mono">{inv.dueDate}</td>
                  <td className="p-3 font-mono font-semibold">
                    ₹{inv.totalAmount.toLocaleString("en-IN")}
                  </td>
                  <td className="p-3 font-mono">{inv.status}</td>
                  <td className="p-3 flex items-center gap-2">
                    {due > 0 && inv.status !== "VOID" ? (
                      <button
                        type="button"
                        disabled={payingId === inv.id}
                        onClick={() => handlePay(inv.id)}
                        className="bg-[#0F2A47] px-3 py-1.5 font-semibold text-white hover:brightness-95 disabled:opacity-50 cursor-pointer"
                      >
                        {payingId === inv.id
                          ? "Processing..."
                          : `Pay ₹${due.toLocaleString("en-IN")} (Razorpay)`}
                      </button>
                    ) : (
                      <span className="font-mono text-emerald-700 font-semibold">Paid</span>
                    )}
                    <Link
                      href={`/portal/invoices/${inv.id}`}
                      className="border border-[#CBD5E1] px-2.5 py-1.5 text-[11px] font-semibold text-[#171A1F] hover:bg-[#F8FAFC]"
                    >
                      View GST Invoice
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div>
        <h2 className="text-sm font-bold text-[#171A1F] mb-2">Security Deposits</h2>
        <div className="overflow-x-auto border border-[#CBD5E1] bg-white">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#CBD5E1] bg-[#F8FAFC] font-mono uppercase text-[#475569]">
                <th className="p-3">Booking</th>
                <th className="p-3">Held</th>
                <th className="p-3">Refunded</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {deposits.map((d) => (
                <tr key={d.id}>
                  <td className="p-3 font-mono font-bold">{d.bookingNumber}</td>
                  <td className="p-3 font-mono">₹{d.amountHeld.toLocaleString("en-IN")}</td>
                  <td className="p-3 font-mono">₹{d.amountRefunded.toLocaleString("en-IN")}</td>
                  <td className="p-3 font-mono">{d.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { siteConfig } from "@/lib/site-config";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { Card } from "@/components/ui/Card";

export const metadata = {
  title: "Cancellation & Refund Policy",
  description: `Cancellation, rental return, and refundable security deposit rules for ${siteConfig.companyName}.`,
};

export default function RefundPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl px-6">
          <div className="border-b border-white/15 pb-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Rental Policy
            </p>
            <h1 className="mt-2 font-anton text-4xl sm:text-5xl text-white">
              Cancellation &amp; Refund Policy
            </h1>
          </div>

          <Card className="mt-8 space-y-6 p-6 sm:p-8 text-sm leading-relaxed text-white/80">
            <section>
              <h2 className="text-base font-bold text-white">1. Booking Cancellation</h2>
              <p className="mt-2">
                Bookings cancelled at least 24 hours before the scheduled technician dispatch
                receive a 100% refund of advance rental and security deposit. Once technician
                dispatch has begun, the one-time installation/mobilisation fee is non-refundable.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-white">2. Early Return &amp; Minimum Term</h2>
              <p className="mt-2">
                Minimum billing period is 1 month. After the first month, rentals may be
                terminated at any time with 7 days&rsquo; pickup notice via the Customer Portal.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-white">3. Security Deposit Refund</h2>
              <p className="mt-2">
                Security deposits are refunded via Razorpay to the original payment method
                within 5–7 working days after equipment pickup and yard inspection. Deductions,
                if any, are limited to verified physical damage, missing accessories, or unpaid
                rental dues documented in the inspection report.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-white">4. Hardware Faults</h2>
              <p className="mt-2">
                Equipment that fails due to normal wear or manufacturing defect is replaced at
                no extra charge. If an outage exceeds our SLA due to our fault, pro-rata rental
                credit is applied to the next invoice.
              </p>
            </section>
          </Card>
        </div>
      </main>
      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

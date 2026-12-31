import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { CheckoutClient } from "@/components/CheckoutClient";

export const metadata = {
  title: "Rental Checkout",
  description: "Complete site address, KYC ID check, and rental agreement to book CCTV and WiFi equipment.",
};

export default function CheckoutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-[1240px] px-6">
          <div className="mb-8 border-b border-white/15 pb-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Site Booking &amp; KYC
            </p>
            <h1 className="mt-1 font-anton text-4xl text-white">Checkout</h1>
          </div>
          <CheckoutClient />
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

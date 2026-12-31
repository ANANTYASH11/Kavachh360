import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { Card } from "@/components/ui/Card";

export const metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers about CCTV rental deposits, off-grid solar cameras, GST billing, theft/damage liability, and extensions.",
};

const FAQS = [
  {
    q: "What if our construction site has no EB power or wired internet?",
    a: "Our Off-Grid Solar 4G Camera Poles and Industrial 4G/5G Site WiFi units run on 100W solar panels with 72-hour LiFePO4 battery backup and dual-SIM cellular connectivity.",
  },
  {
    q: "How does the refundable security deposit work?",
    a: "Each booking requires a refundable security deposit (typically 1.5x monthly rental, depending on hardware value). It is refunded after equipment pickup and inspection.",
  },
  {
    q: "What happens if a camera stops working or gets damaged on site?",
    a: "Hardware faults are covered under our rental SLA and swapped within 24 hours. Physical damage or theft caused by site negligence is documented via an incident report and billed against the deposit or repair estimate.",
  },
  {
    q: "Do you provide GST tax invoices?",
    a: "Yes. All monthly rental invoices and setup fees include 18% GST with your company GSTIN so your accounts team can claim input tax credit.",
  },
  {
    q: "Can we extend the rental if our project is delayed?",
    a: "Yes. You can request a rental extension or schedule a pickup directly from your Customer Portal.",
  },
];

export default function FaqPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl px-6">
          <div className="border-b border-white/15 pb-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">FAQ</p>
            <h1 className="mt-2 font-anton text-4xl sm:text-5xl text-white">
              Frequently Asked Questions
            </h1>
          </div>

          <Card className="mt-8 divide-y divide-white/15">
            {FAQS.map((item) => (
              <div key={item.q} className="p-6">
                <h2 className="text-base font-bold text-white">{item.q}</h2>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{item.a}</p>
              </div>
            ))}
          </Card>
        </div>
      </main>
      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

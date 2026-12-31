import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { ScrollStorySection } from "@/components/three/ScrollStorySection";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";

export const metadata = {
  title: "How It Works",
  description:
    "How temporary site security rental works: site survey, installation, remote monitoring, maintenance, and pickup.",
};

const STEPS = [
  {
    num: "01",
    title: "Quote & On-Site Survey",
    detail:
      "Start with our online Quote Builder or call dispatch. For multi-acre or off-grid sites, a field technician visits to check gate positions, blind spots, sunlight for solar poles, and 4G/5G signal strength.",
  },
  {
    num: "02",
    title: "Deployment & Commissioning (24–48 Hours)",
    detail:
      "Our crew brings pre-configured cameras, poles, routers, and alarms. We mount poles using weighted bases or perimeter clamps—avoiding permanent trenching—and share mobile/desktop viewing access on the spot.",
  },
  {
    num: "03",
    title: "Active Rental, Monitoring & 24h Hardware Swap",
    detail:
      "Automated health checks track camera uptime, battery charge, and SIM connectivity. If a unit goes offline or is damaged by site work, we dispatch a replacement within 24 hours.",
  },
  {
    num: "04",
    title: "Extension or Pickup & Deposit Refund",
    detail:
      "Projects often run longer than planned. Extend month-to-month from your Customer Portal, or schedule a pickup date. Once equipment is inspected, your security deposit is refunded.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-5xl px-6">
          <div className="border-b border-white/15 pb-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Operational Process
            </p>
            <h1 className="mt-2 font-anton text-4xl sm:text-5xl text-white">
              How It Works
            </h1>
          </div>

          <div className="mt-8 space-y-4">
            {STEPS.map((s) => (
              <Card key={s.num} className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-12">
                <div className="sm:col-span-2">
                  <span className="font-mono text-2xl font-bold text-[#E0A526]">{s.num}</span>
                </div>
                <div className="sm:col-span-10">
                  <h2 className="text-xl font-bold text-white">{s.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-white/75">{s.detail}</p>
                </div>
              </Card>
            ))}
          </div>

          <ScrollStorySection />

          <div className="mt-10 border border-[#E0A526]/40 bg-[#0b1626] p-6 text-white sm:flex sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-bold">Ready to price your site?</h3>
              <p className="text-sm text-white/75">
                Get a monthly estimate with GST in under 2 minutes.
              </p>
            </div>
            <LinkButton href="/quote" variant="primary" className="mt-4 sm:mt-0">
              Open Quote Builder
            </LinkButton>
          </div>
        </div>
      </main>
      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

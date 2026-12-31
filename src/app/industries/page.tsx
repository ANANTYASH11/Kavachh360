import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";

export const metadata = {
  title: "Industries Served",
  description:
    "Temporary security and site WiFi for builders, civil contractors, site managers, material yards, and event organisers.",
};

const INDUSTRIES = [
  {
    title: "Builders & Real Estate Developers",
    challenges:
      "Multi-phase residential and commercial projects need gate monitoring, rebar/cement store protection, and remote visibility for project heads.",
    recommended: "Solar 4G Camera Poles, Gate Bullet CCTV, Biometric Labour Access Control",
  },
  {
    title: "Civil & Infrastructure Contractors",
    challenges:
      "Roadworks, metro corridors, and utility trenches move every few weeks and rarely have fixed EB power or wired broadband.",
    recommended: "Off-Grid Solar Camera Poles, Dual-SIM 4G/5G Routers, Portable Intrusion Alarms",
  },
  {
    title: "Site Managers & Material Yards",
    challenges:
      "Diesel pilferage, night-time boundary breaches, and unlogged truck arrivals create direct project losses.",
    recommended: "PTZ Overview Cameras, Night-Watch Remote Monitoring, Perimeter PIR Beams",
  },
  {
    title: "Event Organisers & Pop-Up Venues",
    challenges:
      "Exhibitions, concerts, and corporate offsites require temporary entry-gate CCTV and high-capacity 5G WiFi for 3 to 30 days.",
    recommended: "4MP Gate Cameras, Industrial 5G WiFi Units, Short-Term Rapid Install",
  },
];

export default function IndustriesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-[1240px] px-6">
          <div className="border-b border-white/15 pb-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Who We Serve
            </p>
            <h1 className="mt-2 font-anton text-4xl sm:text-5xl text-white">
              Industries &amp; Use Cases
            </h1>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {INDUSTRIES.map((ind) => (
              <Card key={ind.title} className="p-6">
                <h2 className="text-xl font-bold text-white">{ind.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-white/75">{ind.challenges}</p>
                <div className="mt-5 border-t border-white/15 pt-4">
                  <p className="text-xs font-bold uppercase text-[#E0A526]">
                    Typical Rental Setup
                  </p>
                  <p className="mt-1 text-sm font-medium text-white">{ind.recommended}</p>
                </div>
              </Card>
            ))}
          </div>

          <div className="mt-10 text-center">
            <LinkButton href="/quote" variant="primary" className="px-6 py-3">
              Configure Setup for Your Site
            </LinkButton>
          </div>
        </div>
      </main>
      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

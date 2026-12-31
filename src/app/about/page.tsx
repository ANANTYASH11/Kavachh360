import { siteConfig } from "@/lib/site-config";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { FloatingContactBar } from "@/components/FloatingContactBar";
import { Card } from "@/components/ui/Card";

export const metadata = {
  title: "About Us",
  description: `About ${siteConfig.companyName}, temporary site CCTV, solar poles, and 4G/5G WiFi rentals.`,
};

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl px-6">
          <div className="border-b border-white/15 pb-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Local Operations
            </p>
            <h1 className="mt-2 font-anton text-4xl sm:text-5xl text-white">
              About {siteConfig.companyName}
            </h1>
          </div>

          <Card className="mt-8 space-y-6 p-6 sm:p-8 text-sm leading-relaxed text-white/80">
            <p>
              {siteConfig.companyName} supplies rental security cameras, solar camera poles,
              industrial 4G/5G WiFi routers, intrusion alarms, and gate access control to
              temporary work sites
              {siteConfig.serviceArea ? ` across ${siteConfig.serviceArea}` : ""}.
            </p>
            <p>
              Buying surveillance hardware for a temporary site creates three problems: upfront
              capital lock-in, equipment wear or theft between sites, and nobody on staff to
              maintain SIM cards, solar batteries, and firmware. Our rental model turns site
              security into a predictable monthly service with GST invoicing and field support.
            </p>
            {(siteConfig.address || siteConfig.serviceArea || siteConfig.gstin) && (
              <div className="border-t border-white/15 pt-5 space-y-1">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
                  Dispatch Yard &amp; Coverage
                </h2>
                {siteConfig.address && (
                  <p className="mt-2 font-medium text-white">{siteConfig.address}</p>
                )}
                {siteConfig.serviceArea && (
                  <p className="text-white/75">Service Area: {siteConfig.serviceArea}</p>
                )}
                {siteConfig.gstin && (
                  <p className="font-mono text-xs text-white/65">GSTIN: {siteConfig.gstin}</p>
                )}
              </div>
            )}
          </Card>
        </div>
      </main>
      <PublicFooter />
      <FloatingContactBar />
    </div>
  );
}

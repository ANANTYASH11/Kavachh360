import { siteConfig } from "@/lib/site-config";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { Card } from "@/components/ui/Card";

export const metadata = {
  title: "Rental Terms & Conditions",
  description: `Equipment rental terms, security deposit policy, and SLA for ${siteConfig.companyName}.`,
};

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl px-6">
          <Card className="p-6 sm:p-10">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Rental Agreement
            </p>
            <h1 className="mt-2 font-anton text-4xl text-white">Terms &amp; Conditions</h1>
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-white/80">
              <p>
                1. <strong className="text-white">Ownership:</strong> All CCTV cameras, poles,
                routers, SIM cards, and alarm kits remain the sole property of{" "}
                {siteConfig.companyName} throughout the rental period.
              </p>
              <p>
                2. <strong className="text-white">Billing &amp; GST:</strong> Monthly rental is
                billed in advance plus 18% GST. A refundable security deposit is collected prior
                to dispatch and returned within 7 working days of equipment recovery and inspection.
              </p>
              <p>
                3. <strong className="text-white">Site Care &amp; Liability:</strong> Customers
                must ensure safe site access for installation and maintenance technicians. Theft or
                physical damage due to site negligence is chargeable at documented repair or
                replacement value.
              </p>
              <p>
                4. <strong className="text-white">Coverage Disclaimer:</strong> Any coverage cones
                or estimates shown on our website or 3D planner are approximate and subject to
                on-site survey.
              </p>
            </div>
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

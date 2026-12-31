import { siteConfig } from "@/lib/site-config";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { Card } from "@/components/ui/Card";

export const metadata = {
  title: "Privacy Policy (DPDP Act 2023)",
  description: `Privacy policy and DPDP Act 2023 data protection notice for ${siteConfig.companyName}.`,
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl px-6">
          <Card className="p-6 sm:p-10">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              India DPDP Act, 2023 Compliance
            </p>
            <h1 className="mt-2 font-anton text-4xl text-white">Privacy Policy</h1>
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-white/80">
              <p>
                {siteConfig.companyName} (&ldquo;Data Fiduciary&rdquo;) collects personal data
                (name, phone number, work email, company GSTIN, and site addresses) solely with
                your explicit consent to prepare equipment rental quotes, schedule technician
                visits, issue GST invoices, and provide support.
              </p>
              <h2 className="pt-2 text-base font-bold text-[#E0A526]">
                1. Purpose Limitation &amp; Storage
              </h2>
              <p>
                We do not sell or rent your contact details to third parties. Payment processing is
                handled via Razorpay, and site/incident photos are stored in encrypted
                S3-compatible object storage.
              </p>
              <h2 className="pt-2 text-base font-bold text-[#E0A526]">
                2. Your Rights as a Data Principal
              </h2>
              <p>
                Under the Digital Personal Data Protection Act, 2023, you may request access to,
                correction of, or erasure of your personal data (subject to statutory GST billing
                retention requirements) by emailing{" "}
                <span className="font-mono text-white">{siteConfig.email}</span>.
              </p>
            </div>
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

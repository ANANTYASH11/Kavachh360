import { Clock, Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { ContactFormClient } from "@/components/ContactFormClient";
import { Card } from "@/components/ui/Card";

export const metadata = {
  title: "Contact Operations",
  description: `Contact ${siteConfig.companyName} for temporary CCTV, solar camera poles, and site WiFi rentals${
    siteConfig.serviceArea ? ` in ${siteConfig.serviceArea}` : ""
  }.`,
};

export default function ContactPage() {
  const whatsappUrl = siteConfig.whatsapp
    ? `https://wa.me/${siteConfig.whatsapp}`
    : "";
  const hasAnyContact = Boolean(
    siteConfig.phone ||
      whatsappUrl ||
      siteConfig.email ||
      siteConfig.address ||
      siteConfig.serviceArea ||
      siteConfig.workingHours
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#050a12] text-white">
      <PublicHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-[1240px] px-6">
          <div className="border-b border-white/15 pb-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
              Operations &amp; Dispatch
            </p>
            <h1 className="mt-2 font-anton text-4xl sm:text-5xl text-white">
              Contact Us
            </h1>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <Card className="p-6 space-y-5">
                {!hasAnyContact && (
                  <p className="text-sm text-white/75">
                    Send your site location and requirement using the form and our team will respond.
                  </p>
                )}
                {siteConfig.phone && (
                  <div className="flex items-start gap-3">
                    <Phone className="h-5 w-5 text-[#E0A526] mt-0.5" />
                    <div>
                      <p className="font-mono text-xs uppercase text-white/60">Phone</p>
                      <a
                        href={`tel:${siteConfig.phone.replace(/\s+/g, "")}`}
                        className="font-mono text-base font-semibold text-white hover:text-[#E0A526]"
                      >
                        {siteConfig.phone}
                      </a>
                    </div>
                  </div>
                )}
                {whatsappUrl && (
                  <div className="flex items-start gap-3">
                    <MessageSquare className="h-5 w-5 text-[#E0A526] mt-0.5" />
                    <div>
                      <p className="font-mono text-xs uppercase text-white/60">WhatsApp</p>
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-semibold text-[#E0A526] underline"
                      >
                        Chat with Dispatch on WhatsApp
                      </a>
                    </div>
                  </div>
                )}
                {siteConfig.email && (
                  <div className="flex items-start gap-3">
                    <Mail className="h-5 w-5 text-[#E0A526] mt-0.5" />
                    <div>
                      <p className="font-mono text-xs uppercase text-white/60">Email</p>
                      <a
                        href={`mailto:${siteConfig.email}`}
                        className="font-mono text-sm text-white hover:text-[#E0A526]"
                      >
                        {siteConfig.email}
                      </a>
                    </div>
                  </div>
                )}
                {(siteConfig.address || siteConfig.serviceArea) && (
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-[#E0A526] mt-0.5" />
                    <div>
                      <p className="font-mono text-xs uppercase text-white/60">Yard &amp; Service Area</p>
                      {siteConfig.address && (
                        <p className="text-sm text-white">{siteConfig.address}</p>
                      )}
                      {siteConfig.serviceArea && (
                        <p className="mt-1 text-xs text-white/65">
                          Service Area: {siteConfig.serviceArea}
                        </p>
                      )}
                    </div>
                  </div>
                )}
                {siteConfig.workingHours && (
                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-[#E0A526] mt-0.5" />
                    <div>
                      <p className="font-mono text-xs uppercase text-white/60">Working Hours</p>
                      <p className="text-sm text-white">{siteConfig.workingHours}</p>
                    </div>
                  </div>
                )}
              </Card>
            </div>

            <Card className="lg:col-span-7 p-6 sm:p-8">
              <h2 className="text-xl font-bold text-white mb-4">Send a Requirement</h2>
              <ContactFormClient />
            </Card>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

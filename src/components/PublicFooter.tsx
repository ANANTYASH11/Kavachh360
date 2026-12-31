import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
} from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { BrandLogo } from "@/components/BrandLogo";

export function PublicFooter() {
  const whatsappUrl = siteConfig.whatsapp
    ? `https://wa.me/${siteConfig.whatsapp}`
    : "";

  return (
    <footer className="border-t border-white/15 bg-[#050a12] text-white">
      {/* Top Dispatch CTA Strip */}
      <div className="border-b border-white/10 bg-[#08111e]">
        <div className="mx-auto flex max-w-[1240px] flex-col items-start justify-between gap-6 px-6 py-8 md:flex-row md:items-center">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
              Fast Site Deployment
            </p>
            <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl tracking-wide text-white sm:text-3xl">
              Need cameras &amp; WiFi on your site?
            </h2>
            {siteConfig.serviceArea && (
              <p className="mt-1 text-sm text-white/70">
                Active service area: {siteConfig.serviceArea}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/quote"
              className="inline-flex items-center gap-2 bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[#050a12] transition hover:brightness-110"
            >
              Get a quote
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-white/25 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-white transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <MessageSquare className="h-4 w-4 text-[var(--accent)]" />
                WhatsApp Dispatch
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="mx-auto max-w-[1240px] px-6 py-12 lg:py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand & Operations */}
          <div className="lg:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <BrandLogo className="h-8 w-8 shrink-0" />
              <span className="text-lg font-bold tracking-tight text-white">
                {siteConfig.companyName}
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/70">
              Temporary CCTV, solar camera poles, and 4G/5G site WiFi on monthly rent.
            </p>

            <div className="mt-6 space-y-2.5 text-sm text-white/80">
              {siteConfig.phone && (
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <a
                    href={`tel:${siteConfig.phone.replace(/\s+/g, "")}`}
                    className="font-mono transition hover:text-[var(--accent)]"
                  >
                    {siteConfig.phone}
                  </a>
                </div>
              )}
              {siteConfig.email && (
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="font-mono transition hover:text-[var(--accent)]"
                  >
                    {siteConfig.email}
                  </a>
                </div>
              )}
              {siteConfig.serviceArea && (
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span className="text-white/70">{siteConfig.serviceArea}</span>
                </div>
              )}
              {siteConfig.workingHours && (
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span className="text-white/70">{siteConfig.workingHours}</span>
                </div>
              )}
            </div>
          </div>

          {/* Equipment Column */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
              Equipment
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li>
                <Link href="/equipment" className="transition hover:text-[var(--accent)]">
                  All Equipment
                </Link>
              </li>
              <li>
                <Link href="/packages" className="transition hover:text-[var(--accent)]">
                  Packages &amp; Pricing
                </Link>
              </li>
              <li>
                <Link href="/site-planner" className="transition hover:text-[var(--accent)]">
                  3D Site Demo
                </Link>
              </li>
              <li>
                <Link href="/quote" className="transition hover:text-[var(--accent)]">
                  Quote Builder
                </Link>
              </li>
            </ul>
          </div>

          {/* Company Column */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li>
                <Link href="/how-it-works" className="transition hover:text-[var(--accent)]">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/industries" className="transition hover:text-[var(--accent)]">
                  Industries Served
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition hover:text-[var(--accent)]">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/faq" className="transition hover:text-[var(--accent)]">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition hover:text-[var(--accent)]">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Portal Column */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
              Legal &amp; Portal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li>
                <Link href="/portal" className="transition hover:text-[var(--accent)]">
                  Customer Portal
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="transition hover:text-[var(--accent)]">
                  Privacy Policy (DPDP)
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition hover:text-[var(--accent)]">
                  Rental Terms
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="transition hover:text-[var(--accent)]">
                  Cancellation &amp; Refunds
                </Link>
              </li>
              {whatsappUrl && (
                <li>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 transition hover:text-[var(--accent)]"
                  >
                    WhatsApp Support
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Bottom Metadata Bar */}
        <div className="mt-12 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/55 md:flex-row md:items-center">
          <p>© {new Date().getFullYear()} {siteConfig.companyName}. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono">
            {siteConfig.address && <span>{siteConfig.address}</span>}
            {siteConfig.gstin && (
              <span className="border border-white/15 bg-white/[0.03] px-2.5 py-1 text-white/75">
                GSTIN: {siteConfig.gstin}
              </span>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, Phone, ShoppingCart, X } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { useCart } from "@/context/CartContext";
import { BrandLogo } from "@/components/BrandLogo";
import { LinkButton } from "@/components/ui/Button";

const NAV_LINKS = [
  { href: "/equipment", label: "Equipment" },
  { href: "/packages", label: "Packages" },
  { href: "/site-planner", label: "3D Site Demo" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/quote", label: "Quote" },
  { href: "/contact", label: "Contact" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { totalItems, openCart } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-white/15 bg-[#050a12] text-white">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-6">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <BrandLogo className="h-7 w-7 shrink-0" />
          <span className="text-lg font-bold tracking-tight text-white">
            {siteConfig.companyName}
          </span>
        </Link>

        <nav className="hidden items-center gap-5 min-[1100px]:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href ||
              (link.href !== "/" && pathname?.startsWith(`${link.href}/`));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap text-sm font-medium transition-colors ${
                  active
                    ? "text-[var(--accent)] font-semibold"
                    : "text-white/80 hover:text-[var(--accent)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 shrink-0 min-[1100px]:flex">
          {siteConfig.phone && (
            <a
              href={`tel:${siteConfig.phone.replace(/\s+/g, "")}`}
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-white/85 hover:text-[var(--accent)]"
            >
              <Phone className="h-4 w-4 text-[var(--accent)]" />
              {siteConfig.phone}
            </a>
          )}
          <button
            type="button"
            onClick={openCart}
            aria-label="Open rental cart"
            className="relative inline-flex items-center gap-1.5 border border-white/25 bg-[#0b1626] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#E0A526] cursor-pointer"
          >
            <ShoppingCart className="h-4 w-4 text-[#E0A526]" />
            <span>Cart</span>
            {totalItems > 0 && (
              <span className="ml-0.5 rounded-full bg-[#E0A526] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#050a12]">
                {totalItems}
              </span>
            )}
          </button>
          <LinkButton href="/login" variant="outline" className="px-3.5 py-1.5 text-xs">
            Portal
          </LinkButton>
          <LinkButton href="/quote" variant="primary" className="px-4 py-1.5 text-xs">
            Get a quote
          </LinkButton>
        </div>

        <div className="flex items-center gap-2 min-[1100px]:hidden">
          <button
            type="button"
            onClick={openCart}
            aria-label="Open rental cart"
            className="relative inline-flex items-center justify-center border border-white/25 bg-[#0b1626] p-2 text-white cursor-pointer"
          >
            <ShoppingCart className="h-5 w-5 text-[#E0A526]" />
            {totalItems > 0 && (
              <span className="absolute -right-1.5 -top-1.5 rounded-full bg-[#E0A526] px-1.5 font-mono text-[10px] font-bold text-[#050a12]">
                {totalItems}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"}
            className="inline-flex items-center justify-center border border-white/25 bg-[#0b1626] p-2 text-white cursor-pointer"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-white/15 bg-[#0b1626] px-6 py-4 min-[1100px]:hidden">
          <nav className="flex flex-col space-y-3">
            {NAV_LINKS.map((link) => {
              const active =
                pathname === link.href ||
                (link.href !== "/" && pathname?.startsWith(`${link.href}/`));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={`text-sm font-medium ${
                    active ? "text-[var(--accent)] font-semibold" : "text-white/90 hover:text-[var(--accent)]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <div className="flex flex-col gap-2 pt-3 border-t border-white/15">
              <LinkButton href="/quote" variant="primary" onClick={() => setOpen(false)}>
                Get a quote
              </LinkButton>
              <LinkButton href="/login" variant="outline" onClick={() => setOpen(false)}>
                Portal
              </LinkButton>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

"use client";

import { useRef, useState } from "react";
import { siteConfig } from "@/lib/site-config";
import { HeroGuardShowcase } from "@/components/three/HeroGuardShowcase";
import type { GuardEquipmentInfo } from "@/components/GuardModel";
import type { GuardViewMode } from "@/components/ReferenceGuardModel";

export function NightHero({
  equipment,
  viewMode = "front",
}: {
  equipment: GuardEquipmentInfo;
  viewMode?: GuardViewMode;
}) {
  const heroRef = useRef<HTMLElement | null>(null);
  const [nightVision, setNightVision] = useState(false);

  const whatsappUrl = siteConfig.whatsapp
    ? `https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent(
        `Hi ${siteConfig.companyName}, I want to rent CCTV / WiFi equipment${
          siteConfig.city ? ` for a site in ${siteConfig.city}` : ""
        }.`
      )}`
    : "";

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--x", `${e.clientX - rect.left}px`);
    el.style.setProperty("--y", `${e.clientY - rect.top}px`);
  }

  return (
    <section
      ref={heroRef}
      id="hero"
      onPointerMove={handlePointerMove}
      className={`night-hero relative min-h-[calc(100svh-64px)] overflow-hidden bg-[#050a12] text-white ${
        nightVision ? "nv" : ""
      }`}
    >
      {/* Background Construction Site SVG */}
      <svg
        className="night-scene absolute inset-0 h-full w-full"
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <rect width="1200" height="700" fill="#1b2d49" />
        <g stroke="#8fa3bf" strokeWidth="9" fill="none">
          <path d="M620 620V180H1040V620M760 620V180M900 620V180M620 290H1040M620 400H1040M620 510H1040" />
          <path d="M1120 620V60H760M1120 60L1060 130M820 60V190" />
        </g>
        <rect y="620" width="1200" height="80" fill="#5b5248" />
        <g fill="#b4683f">
          <path d="M80 620v-60h170v60zM110 560v-45h110v45z" />
        </g>
        <g className="night-intruder" fill="#e8f0ff">
          <circle cx="560" cy="505" r="20" />
          <path d="M535 530h48l16 55-18 4-10-30v65h-16v-40h-8l-14 40h-17l16-68-20 22-12-12z" />
        </g>
        <g className="night-alert" fill="none" stroke="#fff" strokeWidth="4">
          <rect x="505" y="470" width="110" height="165" />
          <text x="505" y="455" fill="#fff" stroke="none" fontSize="24">
            Person detected (demo)
          </text>
        </g>
      </svg>

      {/* Cursor Torch / Night-Vision Scanlines */}
      <div className="night-dark pointer-events-none absolute inset-0 z-[1]" />

      {/* Content Grid */}
      <div className="relative z-10 pointer-events-none mx-auto grid min-h-[calc(100svh-64px)] max-w-[1240px] grid-cols-1 gap-4 px-6 py-5 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <div className="self-center">
          <h1 className="font-anton text-[clamp(2.8rem,7vw,6.2rem)] leading-[1.02] tracking-tight text-white">
            Who&apos;s on your site tonight?
          </h1>
          <p className="mt-4 mb-6 max-w-[30ch] text-lg sm:text-xl text-white/90">
            Rent cameras, solar poles and WiFi until your building is done.
          </p>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              id="nv"
              type="button"
              aria-pressed={nightVision}
              onClick={() => setNightVision((prev) => !prev)}
              className={`border-2 border-[var(--accent)] px-6 py-3.5 text-base font-semibold transition-colors cursor-pointer ${
                nightVision
                  ? "bg-[var(--accent)] text-[#050a12]"
                  : "bg-transparent text-[var(--accent)] hover:bg-[var(--accent)]/10"
              }`}
            >
              {nightVision ? "Switch off night vision" : "Switch on night vision"}
            </button>

            <a
              href="#quote"
              className="inline-block border-2 border-[var(--accent)] bg-[var(--accent)] px-6 py-3.5 text-base font-semibold text-[#050a12] hover:brightness-95"
            >
              Get a quote
            </a>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block border-2 border-white/40 px-6 py-3.5 text-base font-semibold text-white hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                WhatsApp us
              </a>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-white/85">
            <span className="inline-flex items-center gap-1.5">
              <svg className="h-4 w-4 text-[var(--accent)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
              </svg>
              Installation
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg className="h-4 w-4 text-[var(--accent)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              Maintenance
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg className="h-4 w-4 text-[var(--accent)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
              Monthly rental
            </span>
          </div>
        </div>

        {/* #guard container with warm amber upward glow, above torch overlay */}
        <div
          id="guard"
          className="relative z-20 pointer-events-auto self-end flex h-[340px] sm:h-[400px] lg:h-[calc(100svh-104px)] lg:max-h-[520px] w-full items-end justify-center pb-2"
          style={{
            background:
              "radial-gradient(ellipse at 50% 100%, rgba(224, 165, 38, 0.35), transparent 70%)",
          }}
        >
          <HeroGuardShowcase
            equipment={equipment}
            viewMode={viewMode}
            nightVision={nightVision}
          />
        </div>
      </div>
    </section>
  );
}

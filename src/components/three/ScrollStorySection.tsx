"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BellRing, CheckCircle2, HardHat, Radio } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

const STAGES = [
  {
    step: "01",
    title: "Installation (Day 1)",
    status: "DEPLOYING",
    detail:
      "Technicians mount solar poles at the north perimeter and bullet cameras at the main gate without trenching.",
    icon: HardHat,
  },
  {
    step: "02",
    title: "24/7 Health & Feed Monitoring",
    status: "ONLINE · -65 dBm",
    detail:
      "Cameras stream over dual-SIM 4G/5G. Automated 15-minute heartbeats verify solar charge and NVR storage.",
    icon: Radio,
  },
  {
    step: "03",
    title: "After-Hours Intrusion Alert",
    status: "ALERT · 02:14 AM",
    detail:
      "Perimeter PIR beam & camera motion zone trigger near the rebar storage shed. Siren strobe activates.",
    icon: BellRing,
  },
  {
    step: "04",
    title: "Verified Dispatch & Response",
    status: "RESOLVED",
    detail:
      "Night-watch desk verifies the clip and calls the site supervisor within 90 seconds with live gate snapshot.",
    icon: CheckCircle2,
  },
];

export function ScrollStorySection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !containerRef.current) return;

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>("[data-story-step]");
      cards.forEach((card, idx) => {
        ScrollTrigger.create({
          trigger: card,
          start: "top 65%",
          end: "bottom 35%",
          onEnter: () => setActiveIndex(idx),
          onEnterBack: () => setActiveIndex(idx),
        });
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const current = STAGES[activeIndex] ?? STAGES[0];

  return (
    <section ref={containerRef} className="mt-12 border border-white/15 bg-[#0b1626] p-6 sm:p-8 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#E0A526]">
            Demonstration · Simulated Site Scenario
          </span>
          <h2 className="mt-1 font-anton text-2xl sm:text-3xl text-white">
            How Site Security Responds
          </h2>
        </div>
        <span className="border border-white/20 bg-[#050a12] px-2.5 py-1 font-mono text-[11px] text-white/75">
          Scroll or click stages
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sticky Visual Telemetry Panel */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 border border-[#E0A526]/40 bg-[#050a12] p-5 text-white">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="text-[#E0A526]">STAGE {current.step}</span>
              <span
                className={`px-2 py-0.5 ${
                  activeIndex === 2
                    ? "bg-red-600 text-white"
                    : "bg-[#0f2a47] text-white"
                }`}
              >
                {current.status}
              </span>
            </div>
            <div className="mt-6 flex aspect-[16/10] flex-col items-center justify-center border border-white/15 bg-[#0b1626] p-5 text-center">
              <current.icon
                className={`h-10 w-10 ${
                  activeIndex === 2 ? "text-red-500 animate-pulse" : "text-[#E0A526]"
                }`}
              />
              <p className="mt-3 text-base font-bold text-white">{current.title}</p>
              <p className="mt-1 text-xs text-white/75">{current.detail}</p>
            </div>
            <p className="mt-3 font-mono text-[11px] text-white/55">
              Label: Simulated workflow demonstration (not live site telemetry).
            </p>
          </div>
        </div>

        {/* Scrollable Stage Cards */}
        <div className="lg:col-span-7 space-y-4">
          {STAGES.map((stage, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={stage.step}
                type="button"
                data-story-step
                onClick={() => setActiveIndex(idx)}
                className={`block w-full text-left border p-5 transition-colors cursor-pointer ${
                  active
                    ? "border-[#E0A526] bg-[#0f2a47]"
                    : "border-white/15 bg-[#050a12] hover:border-white/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#E0A526]">
                    {stage.step} · {stage.status}
                  </span>
                  <stage.icon className="h-4 w-4 text-white/60" />
                </div>
                <h3 className="mt-2 text-lg font-bold text-white">{stage.title}</h3>
                <p className="mt-1 text-sm text-white/75">{stage.detail}</p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

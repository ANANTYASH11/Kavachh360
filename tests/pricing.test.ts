import { describe, expect, it } from "vitest";
import { calculateQuoteEstimate } from "../src/lib/pricing";

describe("Quote Builder Pricing Engine", () => {
  it("recommends off-grid solar poles and 4G/5G WiFi when power and internet are unavailable", () => {
    const est = calculateQuoteEstimate({
      siteType: "Construction Site",
      areaSqFt: 20000,
      durationMonths: 3,
      entryPoints: 2,
      hasPower: false,
      hasInternet: false,
    });

    const slugs = est.lines.map((l) => l.slug);
    expect(slugs).toContain("4mp-ip-bullet-cctv");
    expect(slugs).toContain("solar-4g-camera-pole");
    expect(slugs).toContain("site-wifi-4g-5g-router");
    expect(slugs).toContain("perimeter-intrusion-alarm");
    expect(est.durationDiscountPct).toBe(0);
    expect(est.gstAmount).toBe(Math.round(est.discountedMonthly * 0.18));
    expect(est.monthlyWithGst).toBe(est.discountedMonthly + est.gstAmount);
  });

  it("applies 5% discount for 6-11 months and 10% discount for 12+ months", () => {
    const sixMonth = calculateQuoteEstimate({
      siteType: "Warehouse / Godown",
      areaSqFt: 10000,
      durationMonths: 6,
      entryPoints: 2,
      hasPower: true,
      hasInternet: true,
    });
    expect(sixMonth.durationDiscountPct).toBe(5);

    const twelveMonth = calculateQuoteEstimate({
      siteType: "Warehouse / Godown",
      areaSqFt: 10000,
      durationMonths: 12,
      entryPoints: 2,
      hasPower: true,
      hasInternet: true,
    });
    expect(twelveMonth.durationDiscountPct).toBe(10);
    expect(twelveMonth.discountedMonthly).toBeLessThan(sixMonth.discountedMonthly);
  });
});

import "dotenv/config";
import { describe, expect, it } from "vitest";
import { maskTarget, normalizeIndianPhone } from "../src/lib/otp";
import { calculateQuoteEstimate } from "../src/lib/pricing";

describe("OTP phone normalization & masking", () => {
  it("normalizes 10-digit Indian phone numbers to +91", () => {
    expect(normalizeIndianPhone("9845011001")).toBe("+919845011001");
    expect(normalizeIndianPhone("91 98450 11001")).toBe("+919845011001");
  });

  it("masks phone numbers and emails cleanly", () => {
    expect(maskTarget("+919845011001")).toBe("*********1001");
    expect(maskTarget("owner@cctvwallah.in")).toBe("ow***@cctvwallah.in");
  });
});

describe("Pricing & GST calculation", () => {
  it("computes positive monthly rental and 18% GST", () => {
    const res = calculateQuoteEstimate(
      {
        siteType: "Construction Site",
        areaSqFt: 10000,
        durationMonths: 3,
        entryPoints: 2,
        hasPower: true,
        hasInternet: false,
      },
      {
        "4mp-ip-bullet-cctv": {
          name: "4MP Bullet CCTV",
          baseMonthlyRate: 1450,
          setupFee: 500,
        },
        "site-wifi-4g-5g-router": {
          name: "Site WiFi Router",
          baseMonthlyRate: 2400,
          setupFee: 800,
        },
      }
    );
    expect(res.subtotalMonthly).toBeGreaterThan(0);
    expect(res.gstAmount).toBe(Math.round(res.discountedMonthly * 0.18));
  });
});

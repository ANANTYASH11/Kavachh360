import "dotenv/config";
import { describe, expect, it } from "vitest";
import { Role } from "../src/generated/prisma/client";
import {
  getDashboardPathForRole,
  signSessionToken,
  verifySessionToken,
} from "../src/lib/auth";
import { signTestModePayment, verifyRazorpaySignature } from "../src/lib/razorpay";

describe("Authentication, RBAC & Payment Signatures", () => {
  it("routes roles to their proper consoles", () => {
    expect(getDashboardPathForRole(Role.OWNER)).toBe("/admin");
    expect(getDashboardPathForRole(Role.STAFF)).toBe("/admin");
    expect(getDashboardPathForRole(Role.TECHNICIAN)).toBe("/admin");
    expect(getDashboardPathForRole(Role.CUSTOMER)).toBe("/portal");
  });

  it("signs and verifies JWT session tokens and rejects tampered tokens", async () => {
    const token = await signSessionToken({
      userId: "user_1",
      email: "owner@cctvwallah.in",
      name: "Rajesh",
      role: Role.OWNER,
    });
    const decoded = await verifySessionToken(token);
    expect(decoded?.userId).toBe("user_1");
    expect(decoded?.role).toBe(Role.OWNER);

    const tampered = await verifySessionToken(`${token}x`);
    expect(tampered).toBeNull();
  });

  it("verifies valid Razorpay HMAC-SHA256 signatures and rejects invalid ones", () => {
    const orderId = "order_test_123";
    const paymentId = "pay_test_456";
    const sig = signTestModePayment(orderId, paymentId);

    expect(verifyRazorpaySignature(orderId, paymentId, sig)).toBe(true);
    expect(verifyRazorpaySignature(orderId, paymentId, "bad_sig")).toBe(false);
  });
});

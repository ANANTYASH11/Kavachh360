import crypto from "node:crypto";

export function isRazorpayLiveConfigured(): boolean {
  const keyId = process.env.RAZORPAY_KEY_ID ?? "";
  const secret = process.env.RAZORPAY_KEY_SECRET ?? "";
  return (
    keyId.startsWith("rzp_") &&
    !keyId.includes("placeholder") &&
    secret.length > 10 &&
    !secret.includes("placeholder")
  );
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string
): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET || "rzp_test_secret_placeholder";
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  if (signature.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

export function signTestModePayment(orderId: string, paymentId: string): string {
  const secret = process.env.RAZORPAY_KEY_SECRET || "rzp_test_secret_placeholder";
  return crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

import { prisma } from "@/lib/prisma";

export async function sendCustomerNotification(params: {
  channel: "EMAIL" | "WHATSAPP" | "SMS";
  recipient: string;
  subject?: string;
  message: string;
  bookingId?: string;
}) {
  let status: "SENT" | "FAILED" = "SENT";

  const webhook =
    params.channel === "EMAIL"
      ? process.env.EMAIL_WEBHOOK_URL?.trim()
      : process.env.WHATSAPP_WEBHOOK_URL?.trim();

  if (webhook) {
    try {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      if (!res.ok) status = "FAILED";
    } catch {
      status = "FAILED";
    }
  }

  return prisma.notificationLog.create({
    data: {
      channel: params.channel,
      recipient: params.recipient,
      subject: params.subject ?? null,
      message: params.message,
      status,
      bookingId: params.bookingId ?? null,
    },
  });
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { LeadPriority } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getAIProvider } from "@/lib/ai/provider";
import { formatInr } from "@/lib/pricing";
import { siteConfig } from "@/lib/site-config";
import { recordAuditLog } from "@/lib/audit";

const chatSchema = z.object({
  message: z.string().trim().min(2).max(500),
  leadCapture: z
    .object({
      name: z.string().trim().min(2),
      phone: z.string().trim().min(8),
      city: z.string().trim().min(2),
      siteType: z.string().trim().min(2),
      dpdpConsent: z.literal(true),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request." },
        { status: 400 }
      );
    }

    // If visitor submitted lead handover details, save Lead with DPDP consent
    if (parsed.data.leadCapture) {
      const lc = parsed.data.leadCapture;
      const lead = await prisma.lead.create({
        data: {
          name: lc.name,
          phone: lc.phone,
          city: lc.city,
          siteType: lc.siteType,
          areaSqFt: 15000,
          durationMonths: 3,
          entryPoints: 1,
          hasPower: false,
          hasInternet: false,
          estimatedMonthly: 4800,
          estimatedGst: 864,
          priority: LeadPriority.MEDIUM,
          source: "SITE_ASSISTANT",
          dpdpConsent: true,
          aiSummary: `Site Assistant inquiry: ${parsed.data.message}`,
        },
      });
      await recordAuditLog({
        action: "SITE_ASSISTANT_LEAD_HANDOVER",
        entityType: "Lead",
        entityId: lead.id,
        metadata: { city: lc.city },
      });
      return NextResponse.json({
        reply: `Thank you, ${lc.name}. Your inquiry (Ref: ${lead.id}) has been handed over to our dispatch team. They will call you on ${lc.phone} to confirm a site survey.`,
        leadId: lead.id,
      });
    }

    // Ground strictly in DB services and packages
    const [services, packages] = await Promise.all([
      prisma.service.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.package.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      }),
    ]);

    const provider = getAIProvider();
    if (provider.name !== "deterministic-grounded") {
      const catalogText = services
        .map(
          (s) =>
            `- ${s.name}: ${formatInr(s.baseMonthlyRate)}/${s.unitLabel}, setup ${formatInr(
              s.setupFee
            )}. ${s.shortDesc}`
        )
        .join("\n");
      const pkgText = packages
        .map((p) => `- ${p.name} (${p.targetSiteType}): ${formatInr(p.monthlyRate)}/mo`)
        .join("\n");

      const systemPrompt = `You are the ${siteConfig.companyName} Site Assistant. Reply in the same language as the customer (English, Hindi, or Punjabi). Answer ONLY using the verified catalog, prices, packages, and rental terms below. Never invent prices, discounts, or SLAs not listed. Recommend a practical setup and offer to connect the user with our human team (ask for name, phone, site location, and consent).\n\nRENTAL TERMS:\n- 18% GST applies to monthly rental & setup.\n- Refundable security deposit (typically 1.5x monthly rental) returned after pickup inspection.\n- Includes installation, monitoring, and 24-hour hardware swap SLA.\n\nSERVICES:\n${catalogText}\n\nPACKAGES:\n${pkgText}`;
      const reply = await provider.generate(systemPrompt, parsed.data.message);
      return NextResponse.json({ reply, provider: provider.name });
    }

    // Deterministic grounded response from live DB records (English, Hindi, Punjabi)
    const rawMsg = parsed.data.message;
    const q = rawMsg.toLowerCase();
    const isPunjabi =
      /[\u0A00-\u0A7F]/.test(rawMsg) ||
      /\b(chahida|kiraye|kinna|sat sri akal)\b/i.test(rawMsg);
    const isHindi =
      !isPunjabi &&
      (/[\u0900-\u097F]/.test(rawMsg) ||
        /\b(chahiye|kiraya|kitna|namaste|kaise|bijli)\b/i.test(rawMsg));

    const matches = services.filter(
      (s) =>
        ((q.includes("solar") || q.includes("power") || q.includes("बिजली") || q.includes("ਸੋਲਰ")) &&
          s.category === "SOLAR_POLE") ||
        ((q.includes("wifi") || q.includes("4g") || q.includes("5g") || q.includes("internet") || q.includes("इंटरनेट")) &&
          s.category === "CONNECTIVITY") ||
        ((q.includes("cctv") || q.includes("camera") || q.includes("कैमरा") || q.includes("ਕੈਮਰਾ")) &&
          s.category === "CCTV") ||
        ((q.includes("alarm") || q.includes("intrusion")) && s.category === "ALARM") ||
        ((q.includes("biometric") || q.includes("access")) && s.category === "ACCESS_CONTROL")
    );

    const list = (matches.length > 0 ? matches : services.slice(0, 4))
      .map(
        (s) =>
          `• ${s.name}: ${formatInr(s.baseMonthlyRate)} / ${s.unitLabel} (Setup: ${
            s.setupFee > 0 ? formatInr(s.setupFee) : "Included"
          })`
      )
      .join("\n");

    let reply: string;
    if (isPunjabi) {
      reply = `ਸਾਡੇ ਕੈਟਾਲਾਗ ਤੋਂ ਪ੍ਰਮਾਣਿਤ ਕਿਰਾਏ ਦੇ ਵਿਕਲਪ (18% GST ਲਾਗੂ, ਸਾਈਟ ਸਰਵੇ ਤੋਂ ਬਾਅਦ ਅੰਤਿਮ ਪੁਸ਼ਟੀ):\n\n${list}\n\nਜੇ ਤੁਸੀਂ ਇੰਜੀਨੀਅਰ ਨਾਲ ਗੱਲ ਕਰਨਾ ਚਾਹੁੰਦੇ ਹੋ ਤਾਂ ਹੇਠਾਂ "Connect to Engineer" ਬਟਨ ਦਬਾਓ।`;
    } else if (isHindi) {
      reply = `हमारे कैटलॉग से सत्यापित किराया विकल्प (18% GST अतिरिक्त, साइट सर्वे के बाद अंतिम पुष्टि):\n\n${list}\n\nयदि आप इंजीनियर से बात करना चाहते हैं, तो नीचे "Connect to Engineer" बटन दबाएँ।`;
    } else {
      reply = `Here are our verified rental options from our catalog (18% GST applies; final placement confirmed via on-site survey):\n\n${list}\n\nWould you like me to hand your details over to a human engineer? Click "Connect to Engineer" below.`;
    }

    return NextResponse.json({ reply, provider: provider.name });
  } catch (err) {
    console.error("Site assistant error:", err);
    return NextResponse.json({ error: "Assistant unavailable." }, { status: 500 });
  }
}

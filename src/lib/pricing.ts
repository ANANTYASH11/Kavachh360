import { siteConfig } from "@/lib/site-config";

export type SiteType =
  | "Construction Site"
  | "Material Yard"
  | "Warehouse / Godown"
  | "Event Venue"
  | "Infrastructure / Roadwork";

export interface QuoteInput {
  siteType: SiteType;
  areaSqFt: number;
  durationMonths: number;
  entryPoints: number;
  hasPower: boolean;
  hasInternet: boolean;
  includeMonitoring?: boolean;
  includeAccessControl?: boolean;
}

export interface QuoteLineEstimate {
  slug: string;
  label: string;
  quantity: number;
  unitMonthlyRate: number;
  unitSetupFee: number;
  monthlyTotal: number;
  setupTotal: number;
}

export interface QuoteEstimate {
  lines: QuoteLineEstimate[];
  subtotalMonthly: number;
  durationDiscountPct: number;
  discountedMonthly: number;
  setupFeeTotal: number;
  gstAmount: number;
  monthlyWithGst: number;
  depositEstimate: number;
  firstMonthTotalWithGstAndSetup: number;
}

export type ServiceRateMap = Record<
  string,
  { name: string; baseMonthlyRate: number; setupFee: number }
>;

export function calculateQuoteEstimate(
  input: QuoteInput,
  serviceRates?: ServiceRateMap
): QuoteEstimate {
  const rate = (
    slug: string,
    fallbackLabel: string,
    fallbackMonthly: number,
    fallbackSetup: number
  ) => {
    const db = serviceRates?.[slug];
    return {
      label: db?.name ?? fallbackLabel,
      monthly: db?.baseMonthlyRate ?? fallbackMonthly,
      setup: db?.setupFee ?? fallbackSetup,
    };
  };

  const area = Math.max(500, Math.min(500000, input.areaSqFt));
  const entries = Math.max(1, Math.min(20, input.entryPoints));
  const duration = Math.max(1, Math.min(60, input.durationMonths));

  const lines: QuoteLineEstimate[] = [];

  // 1. Entry point bullet cameras (1 per entry point, minimum 2 for perimeter)
  const gateCameras = Math.max(2, entries);
  const bullet = rate("4mp-ip-bullet-cctv", "4MP Weatherproof Bullet CCTV (Gates & Stores)", 1450, 500);
  lines.push({
    slug: "4mp-ip-bullet-cctv",
    label: bullet.label,
    quantity: gateCameras,
    unitMonthlyRate: bullet.monthly,
    unitSetupFee: bullet.setup,
    monthlyTotal: gateCameras * bullet.monthly,
    setupTotal: gateCameras * bullet.setup,
  });

  // 2. Area coverage: solar poles if no power, PTZ/extra bullets if power exists
  const extraZones = Math.max(0, Math.ceil((area - 10000) / 20000));
  if (!input.hasPower) {
    const solarPoles = Math.max(1, extraZones + 1);
    const solar = rate("solar-4g-camera-pole", "Off-Grid Solar 4G Camera Pole", 4800, 2500);
    lines.push({
      slug: "solar-4g-camera-pole",
      label: solar.label,
      quantity: solarPoles,
      unitMonthlyRate: solar.monthly,
      unitSetupFee: solar.setup,
      monthlyTotal: solarPoles * solar.monthly,
      setupTotal: solarPoles * solar.setup,
    });
  } else if (extraZones > 0) {
    const ptzCount = Math.min(4, extraZones);
    const ptz = rate("4g-ptz-dome-camera", "4G PTZ Site Overview Camera", 3200, 1000);
    lines.push({
      slug: "4g-ptz-dome-camera",
      label: ptz.label,
      quantity: ptzCount,
      unitMonthlyRate: ptz.monthly,
      unitSetupFee: ptz.setup,
      monthlyTotal: ptzCount * ptz.monthly,
      setupTotal: ptzCount * ptz.setup,
    });
  }

  // 3. Connectivity if no site internet
  if (!input.hasInternet) {
    const routers = area > 50000 ? 2 : 1;
    const wifi = rate("site-wifi-4g-5g-router", "Industrial 4G/5G Site WiFi Unit", 2400, 800);
    lines.push({
      slug: "site-wifi-4g-5g-router",
      label: wifi.label,
      quantity: routers,
      unitMonthlyRate: wifi.monthly,
      unitSetupFee: wifi.setup,
      monthlyTotal: routers * wifi.monthly,
      setupTotal: routers * wifi.setup,
    });
  }

  // 4. Optional perimeter alarm for high-value storage / construction
  if (input.siteType === "Construction Site" || input.siteType === "Material Yard") {
    const alarm = rate("perimeter-intrusion-alarm", "Wireless Perimeter Intrusion Alarm", 1900, 750);
    lines.push({
      slug: "perimeter-intrusion-alarm",
      label: alarm.label,
      quantity: 1,
      unitMonthlyRate: alarm.monthly,
      unitSetupFee: alarm.setup,
      monthlyTotal: alarm.monthly,
      setupTotal: alarm.setup,
    });
  }

  if (input.includeAccessControl) {
    const access = rate("biometric-gate-access", "Gate Biometric & RFID Access Control", 2600, 1200);
    lines.push({
      slug: "biometric-gate-access",
      label: access.label,
      quantity: 1,
      unitMonthlyRate: access.monthly,
      unitSetupFee: access.setup,
      monthlyTotal: access.monthly,
      setupTotal: access.setup,
    });
  }

  if (input.includeMonitoring) {
    const mon = rate("remote-monitoring-maintenance", "Night-Watch Remote Monitoring & SLA", 3500, 0);
    lines.push({
      slug: "remote-monitoring-maintenance",
      label: mon.label,
      quantity: 1,
      unitMonthlyRate: mon.monthly,
      unitSetupFee: mon.setup,
      monthlyTotal: mon.monthly,
      setupTotal: mon.setup,
    });
  }

  const subtotalMonthly = lines.reduce((sum, l) => sum + l.monthlyTotal, 0);
  const setupFeeTotal = lines.reduce((sum, l) => sum + l.setupTotal, 0);

  // Long-duration rental discount
  let durationDiscountPct = 0;
  if (duration >= 12) durationDiscountPct = 10;
  else if (duration >= 6) durationDiscountPct = 5;

  const discountedMonthly = Math.round(
    subtotalMonthly * (1 - durationDiscountPct / 100)
  );
  const gstAmount = Math.round(discountedMonthly * siteConfig.gstRate);
  const monthlyWithGst = discountedMonthly + gstAmount;
  const setupGst = Math.round(setupFeeTotal * siteConfig.gstRate);
  const depositEstimate = Math.round(discountedMonthly * 1.5);
  const firstMonthTotalWithGstAndSetup =
    monthlyWithGst + setupFeeTotal + setupGst;

  return {
    lines,
    subtotalMonthly,
    durationDiscountPct,
    discountedMonthly,
    setupFeeTotal,
    gstAmount,
    monthlyWithGst,
    depositEstimate,
    firstMonthTotalWithGstAndSetup,
  };
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

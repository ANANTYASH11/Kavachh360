import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import {
  BookingStatus,
  DepositStatus,
  EquipmentCondition,
  EquipmentStatus,
  InvoiceStatus,
  LeadPriority,
  LeadStatus,
  PrismaClient,
  QuoteStatus,
  Role,
  TicketPriority,
  TicketStatus,
  VisitStatus,
  VisitType,
} from "../src/generated/prisma/client";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding CCTV Wallah database...");

  const passwordHash = await bcrypt.hash("DemoPass@123", 10);

  // 1. Users across all 4 roles
  const owner = await prisma.user.upsert({
    where: { email: "owner@cctvwallah.in" },
    update: {},
    create: {
      email: "owner@cctvwallah.in",
      phone: "+91 98450 11001",
      passwordHash,
      name: "Rajesh Kulkarni",
      role: Role.OWNER,
      dpdpConsentAt: new Date(),
    },
  });

  const staff = await prisma.user.upsert({
    where: { email: "staff@cctvwallah.in" },
    update: {},
    create: {
      email: "staff@cctvwallah.in",
      phone: "+91 98450 11002",
      passwordHash,
      name: "Ananya Deshmukh",
      role: Role.STAFF,
      dpdpConsentAt: new Date(),
    },
  });

  const technician = await prisma.user.upsert({
    where: { email: "tech@cctvwallah.in" },
    update: {},
    create: {
      email: "tech@cctvwallah.in",
      phone: "+91 98450 11003",
      passwordHash,
      name: "Vikram Gowda",
      role: Role.TECHNICIAN,
      dpdpConsentAt: new Date(),
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { email: "customer@buildcorp.in" },
    update: {},
    create: {
      email: "customer@buildcorp.in",
      phone: "+91 99001 44556",
      passwordHash,
      name: "Suresh Nair",
      role: Role.CUSTOMER,
      dpdpConsentAt: new Date(),
    },
  });

  const customerProfile = await prisma.customerProfile.upsert({
    where: { userId: customerUser.id },
    update: {},
    create: {
      userId: customerUser.id,
      companyName: "Nandi Infra Projects Pvt Ltd",
      gstin: "29AABCN1234F1Z5",
      billingAddress: "48, Outer Ring Road, Hebbal, Bengaluru 560024",
      city: "Bengaluru",
      notes: "Active commercial builder with 2 ongoing sites.",
    },
  });

  // 2. Sites
  const site1 = await prisma.site.upsert({
    where: { id: "site_hebbal_tower" },
    update: {},
    create: {
      id: "site_hebbal_tower",
      customerId: customerProfile.id,
      name: "Hebbal Commercial Annex",
      siteType: "Construction Site",
      address: "Survey 14, Hebbal Kempapura, Bengaluru 560024",
      city: "Bengaluru",
      areaSqFt: 45000,
      entryPoints: 2,
      hasPower: true,
      hasInternet: false,
      contactName: "Mahesh (Site Engineer)",
      contactPhone: "+91 99001 44559",
    },
  });

  await prisma.site.upsert({
    where: { id: "site_peenya_yard" },
    update: {},
    create: {
      id: "site_peenya_yard",
      customerId: customerProfile.id,
      name: "Peenya Rebar & Material Yard",
      siteType: "Material Yard",
      address: "Plot 19, Peenya 3rd Stage, Bengaluru 560058",
      city: "Bengaluru",
      areaSqFt: 22000,
      entryPoints: 1,
      hasPower: false,
      hasInternet: false,
      contactName: "Ramesh (Yard Supervisor)",
      contactPhone: "+91 99001 44560",
    },
  });

  // 3. Dynamic Services (with 3D specs)
  const servicesData = [
    {
      slug: "4mp-ip-bullet-cctv",
      name: "4MP Weatherproof Bullet CCTV",
      category: "CCTV",
      shortDesc: "IP67-rated 4MP day/night bullet camera with 30m IR night vision and PoE.",
      description:
        "Built for dusty, rain-exposed construction perimeters and entry gates. Includes 30-metre infrared night vision, H.265+ compression, local SD failover, and NVR/cloud recording.",
      unitLabel: "camera / month",
      baseMonthlyRate: 1450,
      setupFee: 500,
      cameraFovDeg: 88,
      cameraRangeMeters: 30,
      specsJson: {
        resolution: "4MP (2560x1440)",
        nightVision: "30m Smart IR",
        ingressProtection: "IP67 Weatherproof",
        power: "PoE / 12V DC",
      },
      sortOrder: 1,
    },
    {
      slug: "4g-ptz-dome-camera",
      name: "4G PTZ Site Overview Camera",
      category: "CCTV",
      shortDesc: "Pan-tilt-zoom 25x optical zoom camera with built-in 4G LTE SIM slot.",
      description:
        "Ideal for wide yards, crane zones, and material storage areas. Remotely pan 360 degrees and zoom in on vehicle plates or unloading bays from your phone.",
      unitLabel: "camera / month",
      baseMonthlyRate: 3200,
      setupFee: 1000,
      cameraFovDeg: 62,
      cameraRangeMeters: 60,
      specsJson: {
        resolution: "4MP 25x Optical Zoom",
        nightVision: "60m Laser/IR",
        connectivity: "Dual-SIM 4G LTE + Ethernet",
        ingressProtection: "IP66",
      },
      sortOrder: 2,
    },
    {
      slug: "solar-4g-camera-pole",
      name: "Off-Grid Solar 4G Camera Pole",
      category: "SOLAR_POLE",
      shortDesc: "4-metre galvanized pole with 100W solar panel, LiFePO4 battery, and 4G camera.",
      description:
        "Zero-trenching perimeter security for sites without EB power or broadband. Rapidly deployed in under 2 hours with 72-hour battery autonomy during overcast days.",
      unitLabel: "pole unit / month",
      baseMonthlyRate: 4800,
      setupFee: 2500,
      cameraFovDeg: 90,
      cameraRangeMeters: 35,
      specsJson: {
        poleHeight: "4m Galvanized Steel",
        solarPanel: "100W Monocrystalline",
        battery: "40Ah LiFePO4 (72h backup)",
        connectivity: "4G LTE Multi-Operator SIM",
      },
      sortOrder: 3,
    },
    {
      slug: "site-wifi-4g-5g-router",
      name: "Industrial 4G/5G Site WiFi Unit",
      category: "CONNECTIVITY",
      shortDesc: "Dual-SIM industrial 4G/5G router with outdoor high-gain WiFi for site offices & cameras.",
      description:
        "Provides reliable internet for site engineers, biometric attendance, and camera backhaul where wired fibre is unavailable.",
      unitLabel: "unit / month",
      baseMonthlyRate: 2400,
      setupFee: 800,
      wifiRangeMeters: 45,
      specsJson: {
        uplink: "5G / 4G LTE Dual-SIM Failover",
        wifiCoverage: "Up to 45m outdoor radius",
        enclosure: "IP65 Weatherproof",
        simPlan: "100 GB/month included",
      },
      sortOrder: 4,
    },
    {
      slug: "perimeter-intrusion-alarm",
      name: "Wireless Perimeter Intrusion Alarm",
      category: "ALARM",
      shortDesc: "PIR motion beams + 110dB siren strobe with instant SMS/app alert.",
      description:
        "Protects cement godowns, copper/cable stores, and fuel tanks after hours with loud deterrence and instant supervisor alerts.",
      unitLabel: "kit / month",
      baseMonthlyRate: 1900,
      setupFee: 750,
      specsJson: {
        sensors: "4x Outdoor PIR / Beam Sensors",
        siren: "110 dB Strobe Siren",
        backup: "24h Internal Battery",
      },
      sortOrder: 5,
    },
    {
      slug: "biometric-gate-access",
      name: "Gate Biometric & RFID Access Control",
      category: "ACCESS_CONTROL",
      shortDesc: "Rugged weatherproof attendance and gate access terminal with turnstile/relay support.",
      description:
        "Track contractor labour entry, prevent unauthorized site access, and sync daily headcounts over 4G.",
      unitLabel: "terminal / month",
      baseMonthlyRate: 2600,
      setupFee: 1200,
      specsJson: {
        capacity: "10,000 Users / 100,000 Logs",
        auth: "Fingerprint + RFID Card + PIN",
        ingressProtection: "IP65",
      },
      sortOrder: 6,
    },
    {
      slug: "remote-monitoring-maintenance",
      name: "Night-Watch Remote Monitoring & SLA",
      category: "SERVICE",
      shortDesc: "After-hours live alert monitoring (8 PM - 6 AM) plus 24-hour hardware swap SLA.",
      description:
        "Our operations desk verifies motion alerts after hours, calls your site supervisor on confirmed intrusion, and dispatches technicians within 24 hours for any hardware fault.",
      unitLabel: "site / month",
      baseMonthlyRate: 3500,
      setupFee: 0,
      specsJson: {
        monitoringWindow: "20:00 to 06:00 IST (or 24/7)",
        hardwareSla: "24-hour replacement guarantee",
        healthChecks: "Automated 15-min heartbeat",
      },
      sortOrder: 7,
    },
  ];

  const serviceMap: Record<string, string> = {};
  for (const s of servicesData) {
    const svc = await prisma.service.upsert({
      where: { slug: s.slug },
      update: s,
      create: s,
    });
    serviceMap[s.slug] = svc.id;
  }

  // 4. Packages
  const pkg1 = await prisma.package.upsert({
    where: { slug: "starter-gate-kit" },
    update: {},
    create: {
      slug: "starter-gate-kit",
      name: "Starter Gate & Store Kit",
      targetSiteType: "Small Plots & Renovations",
      description: "2x 4MP Bullet Cameras + 1x Industrial 4G WiFi Unit + NVR",
      monthlyRate: 4900,
      setupFee: 1500,
      depositAmount: 8000,
      sortOrder: 1,
    },
  });

  await prisma.packageItem.upsert({
    where: {
      packageId_serviceId: {
        packageId: pkg1.id,
        serviceId: serviceMap["4mp-ip-bullet-cctv"],
      },
    },
    update: {},
    create: {
      packageId: pkg1.id,
      serviceId: serviceMap["4mp-ip-bullet-cctv"],
      quantity: 2,
    },
  });
  await prisma.packageItem.upsert({
    where: {
      packageId_serviceId: {
        packageId: pkg1.id,
        serviceId: serviceMap["site-wifi-4g-5g-router"],
      },
    },
    update: {},
    create: {
      packageId: pkg1.id,
      serviceId: serviceMap["site-wifi-4g-5g-router"],
      quantity: 1,
    },
  });

  const pkg2 = await prisma.package.upsert({
    where: { slug: "construction-perimeter-pro" },
    update: {},
    create: {
      slug: "construction-perimeter-pro",
      name: "Construction Perimeter Pro",
      targetSiteType: "Mid-to-Large Construction Sites",
      description:
        "2x Solar 4G Camera Poles + 2x 4MP Gate Cameras + 1x 4G/5G WiFi + Intrusion Alarm",
      monthlyRate: 15800,
      setupFee: 4500,
      depositAmount: 25000,
      sortOrder: 2,
    },
  });

  await prisma.packageItem.upsert({
    where: {
      packageId_serviceId: {
        packageId: pkg2.id,
        serviceId: serviceMap["solar-4g-camera-pole"],
      },
    },
    update: {},
    create: {
      packageId: pkg2.id,
      serviceId: serviceMap["solar-4g-camera-pole"],
      quantity: 2,
    },
  });

  // 5. Equipment Models & Serialized Inventory
  const bulletModel = await prisma.equipmentModel.upsert({
    where: { sku: "CW-BLT-4MP-01" },
    update: {},
    create: {
      serviceId: serviceMap["4mp-ip-bullet-cctv"],
      name: "Hikvision DS-2CD1043G2-I (4MP IP67)",
      sku: "CW-BLT-4MP-01",
      manufacturer: "Hikvision",
      monthlyRate: 1450,
      replacementValue: 7500,
      specsJson: { resolution: "4MP", irRange: "30m" },
    },
  });

  const solarModel = await prisma.equipmentModel.upsert({
    where: { sku: "CW-SOL-4G-01" },
    update: {},
    create: {
      serviceId: serviceMap["solar-4g-camera-pole"],
      name: "SolarGuard 4G Pole Kit v2",
      sku: "CW-SOL-4G-01",
      manufacturer: "CCTV Wallah Custom",
      monthlyRate: 4800,
      replacementValue: 28000,
      specsJson: { solar: "100W", battery: "40Ah LiFePO4" },
    },
  });

  const wifiModel = await prisma.equipmentModel.upsert({
    where: { sku: "CW-WIFI-5G-01" },
    update: {},
    create: {
      serviceId: serviceMap["site-wifi-4g-5g-router"],
      name: "Teltonika RUTX50 Industrial 5G",
      sku: "CW-WIFI-5G-01",
      manufacturer: "Teltonika",
      monthlyRate: 2400,
      replacementValue: 22000,
      specsJson: { dualSim: true, ipRating: "IP65" },
    },
  });

  const itemsToSeed = [
    {
      modelId: bulletModel.id,
      serialNumber: "SN-BLT-2026-001",
      assetTag: "CW-A101",
      status: EquipmentStatus.DEPLOYED,
      condition: EquipmentCondition.EXCELLENT,
      currentSiteId: site1.id,
      warehouseLocation: "Hebbal Commercial Annex",
    },
    {
      modelId: bulletModel.id,
      serialNumber: "SN-BLT-2026-002",
      assetTag: "CW-A102",
      status: EquipmentStatus.DEPLOYED,
      condition: EquipmentCondition.GOOD,
      currentSiteId: site1.id,
      warehouseLocation: "Hebbal Commercial Annex",
    },
    {
      modelId: bulletModel.id,
      serialNumber: "SN-BLT-2026-003",
      assetTag: "CW-A103",
      status: EquipmentStatus.AVAILABLE,
      condition: EquipmentCondition.EXCELLENT,
      warehouseLocation: "Peenya Main Yard - Rack B2",
    },
    {
      modelId: bulletModel.id,
      serialNumber: "SN-BLT-2026-004",
      assetTag: "CW-A104",
      status: EquipmentStatus.AVAILABLE,
      condition: EquipmentCondition.GOOD,
      warehouseLocation: "Peenya Main Yard - Rack B2",
    },
    {
      modelId: solarModel.id,
      serialNumber: "SN-SOL-2026-001",
      assetTag: "CW-S201",
      status: EquipmentStatus.DEPLOYED,
      condition: EquipmentCondition.EXCELLENT,
      currentSiteId: site1.id,
      warehouseLocation: "Hebbal Commercial Annex",
    },
    {
      modelId: solarModel.id,
      serialNumber: "SN-SOL-2026-002",
      assetTag: "CW-S202",
      status: EquipmentStatus.AVAILABLE,
      condition: EquipmentCondition.GOOD,
      warehouseLocation: "Peenya Main Yard - Bay 1",
    },
    {
      modelId: solarModel.id,
      serialNumber: "SN-SOL-2026-003",
      assetTag: "CW-S203",
      status: EquipmentStatus.MAINTENANCE,
      condition: EquipmentCondition.FAIR,
      warehouseLocation: "Peenya Repair Bench",
      notes: "Replacing solar charge controller",
    },
    {
      modelId: wifiModel.id,
      serialNumber: "SN-NET-2026-001",
      assetTag: "CW-W301",
      status: EquipmentStatus.DEPLOYED,
      condition: EquipmentCondition.EXCELLENT,
      currentSiteId: site1.id,
      warehouseLocation: "Hebbal Commercial Annex",
    },
    {
      modelId: wifiModel.id,
      serialNumber: "SN-NET-2026-002",
      assetTag: "CW-W302",
      status: EquipmentStatus.AVAILABLE,
      condition: EquipmentCondition.EXCELLENT,
      warehouseLocation: "Peenya Main Yard - Rack A1",
    },
  ];

  const deployedItemIds: string[] = [];
  for (const item of itemsToSeed) {
    const created = await prisma.equipmentItem.upsert({
      where: { serialNumber: item.serialNumber },
      update: {},
      create: item,
    });
    if (item.status === EquipmentStatus.DEPLOYED) {
      deployedItemIds.push(created.id);
      await prisma.deviceTelemetryMock.upsert({
        where: { equipmentItemId: created.id },
        update: {},
        create: {
          equipmentItemId: created.id,
          isOnline: true,
          signalStrengthDbm: -66,
          batteryPercent: item.serialNumber.includes("SOL") ? 89 : null,
          solarChargingWatts: item.serialNumber.includes("SOL") ? 48.2 : null,
          storageUsedPercent: 42,
          firmwareVersion: "v5.7.12-cw",
          lastHeartbeatAt: new Date(),
        },
      });
    }
  }

  // 6. Sample Lead & Quote
  const lead = await prisma.lead.upsert({
    where: { id: "lead_whitefield_metro" },
    update: {},
    create: {
      id: "lead_whitefield_metro",
      name: "Karthik Reddy",
      phone: "+91 98801 77665",
      email: "karthik@reddybuilders.in",
      companyName: "Reddy Civil Contractors",
      siteType: "Construction Site",
      city: "Bengaluru",
      areaSqFt: 35000,
      durationMonths: 6,
      entryPoints: 2,
      hasPower: false,
      hasInternet: false,
      estimatedMonthly: 12000,
      estimatedGst: 2160,
      status: LeadStatus.QUOTED,
      priority: LeadPriority.HIGH,
      source: "QUOTE_BUILDER",
      assignedToId: staff.id,
    },
  });

  const quote = await prisma.quote.upsert({
    where: { quoteNumber: "QT-2026-0001" },
    update: {},
    create: {
      quoteNumber: "QT-2026-0001",
      leadId: lead.id,
      customerId: customerProfile.id,
      siteId: site1.id,
      status: QuoteStatus.ACCEPTED,
      validUntil: new Date("2027-01-31"),
      subtotalMonthly: 10100,
      setupFee: 4300,
      gstRate: 0.18,
      gstAmount: 1818,
      totalFirstMonth: 16218,
      depositAmount: 15000,
      createdById: staff.id,
      approvedById: owner.id,
    },
  });

  // 7. Active Booking + Non-overlapping Equipment Allocations
  const startDate = new Date("2026-12-01");
  const endDate = new Date("2027-03-01");

  const booking = await prisma.booking.upsert({
    where: { bookingNumber: "BK-2026-0001" },
    update: {},
    create: {
      bookingNumber: "BK-2026-0001",
      quoteId: quote.id,
      customerId: customerProfile.id,
      siteId: site1.id,
      status: BookingStatus.ACTIVE,
      startDate,
      endDate,
      monthlyRate: 10100,
      depositAmount: 15000,
      notes: "2x Bullet cameras at main gate + 1x Solar pole at north corner + 1x 5G router.",
    },
  });

  for (const eqId of deployedItemIds) {
    const existingAlloc = await prisma.bookingEquipment.findFirst({
      where: { bookingId: booking.id, equipmentItemId: eqId, returnedAt: null },
    });
    if (!existingAlloc) {
      await prisma.bookingEquipment.create({
        data: {
          bookingId: booking.id,
          equipmentItemId: eqId,
          startDate,
          endDate,
        },
      });
    }
  }

  // 8. Technician Visit, Invoice, Deposit, Support Ticket, AuditLog
  const existingVisit = await prisma.technicianVisit.findFirst({
    where: { bookingId: booking.id },
  });
  if (!existingVisit) {
    await prisma.technicianVisit.create({
      data: {
        bookingId: booking.id,
        siteId: site1.id,
        technicianId: technician.id,
        visitType: VisitType.INSTALLATION,
        status: VisitStatus.COMPLETED,
        scheduledAt: new Date("2026-12-01T09:30:00Z"),
        completedAt: new Date("2026-12-01T12:15:00Z"),
        notes: "Installed 2 gate bullets and 1 solar pole. Signal strength -66 dBm.",
      },
    });
  }

  await prisma.invoice.upsert({
    where: { invoiceNumber: "INV-2026-0001" },
    update: {},
    create: {
      invoiceNumber: "INV-2026-0001",
      bookingId: booking.id,
      customerId: customerProfile.id,
      status: InvoiceStatus.ISSUED,
      issueDate: new Date("2026-12-25"),
      dueDate: new Date("2027-01-05"),
      subtotal: 10100,
      gstAmount: 1818,
      totalAmount: 11918,
      paidAmount: 0,
    },
  });

  await prisma.securityDeposit.upsert({
    where: { bookingId: booking.id },
    update: {},
    create: {
      bookingId: booking.id,
      customerId: customerProfile.id,
      amountHeld: 15000,
      amountRefunded: 0,
      status: DepositStatus.HELD,
    },
  });

  await prisma.supportTicket.upsert({
    where: { ticketNumber: "TK-2026-0001" },
    update: {},
    create: {
      ticketNumber: "TK-2026-0001",
      customerId: customerProfile.id,
      siteId: site1.id,
      bookingId: booking.id,
      subject: "Adjust angle on Gate Camera 2",
      description: "New material unloading bay opened 15m left of main gate; please tilt camera.",
      priority: TicketPriority.MEDIUM,
      status: TicketStatus.OPEN,
      assignedToId: technician.id,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: owner.id,
      action: "SEED_INITIALIZED",
      entityType: "System",
      entityId: "seed",
      metadata: { message: "Initial seed data populated." },
    },
  });

  console.log("Seeding complete!");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

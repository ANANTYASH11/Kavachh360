export const siteConfig = {
  companyName: process.env.NEXT_PUBLIC_COMPANY_NAME?.trim() || "Kavachh360",
  city: process.env.NEXT_PUBLIC_CITY?.trim() || "",
  serviceArea: process.env.NEXT_PUBLIC_SERVICE_AREA?.trim() || "",
  phone: process.env.NEXT_PUBLIC_PHONE?.trim() || "",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP?.trim() || "",
  email: process.env.NEXT_PUBLIC_EMAIL?.trim() || "",
  address: process.env.NEXT_PUBLIC_ADDRESS?.trim() || "",
  workingHours: process.env.NEXT_PUBLIC_WORKING_HOURS?.trim() || "",
  gstin: process.env.NEXT_PUBLIC_GSTIN?.trim() || "",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000",
  gstRate: 0.18,
};

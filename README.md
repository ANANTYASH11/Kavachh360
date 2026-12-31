# Kavachh360 — Site Security & Connectivity Rental Platform

Full-stack Next.js (App Router), TypeScript, Tailwind CSS, Three.js / React Three Fiber, and PostgreSQL (Prisma) rental e-commerce platform for construction sites and temporary locations.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS 4, `lucide-react`
- **Database & ORM**: PostgreSQL with Prisma ORM 7 (`@prisma/adapter-pg`)
- **3D & Motion**: Three.js, React Three Fiber (`@react-three/fiber`), `@react-three/drei`, GSAP
- **Authentication**: HTTP-only HS256 JWT sessions (`jose`) backed by revocable `UserSession` records, `bcryptjs`, Phone OTP, Password Reset, and mandatory Admin 2-Step Verification (`OWNER`, `STAFF`, `TECHNICIAN`)
- **Payments**: Razorpay (Orders, Checkout.js UPI/Cards/Netbanking, HMAC signature verification, idempotent webhooks, refunds & deposit returns)
- **Validation & Testing**: Zod, Vitest (`npm test`)

---

## Key Features

### 1. Public Website & Interactive 3D
- **Night Hero (`/`)**: Interactive cursor-torch and Night Vision toggle with a rigged 3D security guard, solar pole, bullet camera, WiFi router, torch beam, and megaphone (`src/components/ReferenceGuardModel.tsx`), plus a `< 100px` floating 3D CCTV camera above the **Ask Kavachh360** button (`src/components/three/FloatingCameraWidget.tsx`) with still-image fallback on weak phones or reduced motion.
- **Rental Equipment Catalogue (`/equipment` & `/services`)**:
  - Left-sidebar filters on desktop & bottom sheet on mobile: Category, Monthly Rent, Resolution, Night Vision Range, Power Source, Connectivity, and Live Availability, with removable filter chips and shareable URL query params.
  - Search with live suggestions, Sort (Featured, Real-Order Popularity, Price Low–High, Price High–Low), Grid/List view toggle, and pagination.
  - Product cards with lazy-loaded images, 3 key specs, monthly rent, refundable deposit, live stock count, inline `- | N added | +` cart stepper, and Compare selection.
- **Side-by-Side Comparison (`/compare`)**: Compare up to 3 products with differing rows highlighted (`DIFF`).
- **Product Detail Pages (`/equipment/[slug]` & `/services/[slug]`)**: Image gallery + interactive 3D model viewer (`ProductViewer3D`), duration selector (`1`, `3`, `6`, `12` months with DB duration discounts), quantity, start date, live 18% GST + deposit calculation, What's in the Box, rental terms, FAQs, and related items.
- **3D Construction Site Planner (`/site-planner`)**: Interactive 3D construction site where visitors place, move, and rotate cameras and WiFi units, inspect coverage cones, switch Day/Night mode, preview **View from Camera**, and send the setup to the Quote Builder.
- **Quote Builder (`/quote`) & Packages (`/packages`)**: Real-time monthly + 18% GST estimator saving leads directly to Admin.
- **Trust & Legal Pages**: `/how-it-works`, `/industries`, `/about`, `/contact`, `/faq`, `/privacy` (DPDP), `/terms`, and `/refund-policy`.

### 2. Cart, Checkout & Payments
- **Slide-Out Rental Cart (`CartDrawer.tsx`)**: Persistent `localStorage` cart with start/end dates, site location, live date-range stock availability check (`/api/availability/check`), coupon validation (`/api/coupons/validate`, seeded `SITE10` and `SOLAR500`), installation charge, 18% GST, and refundable deposit.
- **Checkout (`/checkout`)**: Installation site address, preferred slot, Renter ID/KYC check (`AADHAAR`, `PAN`, `GST_CERT`, `COMPANY_ID`), mandatory rental agreement acceptance timestamp, and itemized GST + deposit invoice creation (`/api/checkout`).
- **Razorpay Integration**: Order creation with duplicate-charge guard (`/api/portal/payments/order`), Checkout.js + test-mode simulator (`/api/portal/payments/verify`), idempotent webhooks (`/api/webhooks/razorpay`), printable GST invoices (`/portal/invoices/[id]`), and admin deposit refunds (`/api/admin/refunds`).

### 3. Customer Portal (`/portal`)
- Overview (`/portal`), Order Tracking & Installation Slots / Extension / Return Pickup / Verified Reviews (`/portal/bookings`), Active Equipment & Telemetry (`/portal/equipment`), Quotes (`/portal/quotes`), Invoices & Deposits (`/portal/invoices`), and Support Tickets (`/portal/support`).

### 4. Admin & Operations Panel (`/admin`)
- Role-gated (`OWNER`, `STAFF`, `TECHNICIAN`) operations console with mandatory 2-step login:
  - Leads (`/admin/leads`), Quotes (`/admin/quotes`), Customers & Sites (`/admin/customers`), Bookings (`/admin/bookings`), Serialized Inventory (`/admin/inventory`), Dynamic Services & 3D Models (`/admin/services`), Technician Visits (`/admin/visits`), Invoices & Deposit Refunds (`/admin/invoices`), Damage & Theft Claims (`/admin/incidents`), Revenue/Utilisation Reports & CSV Export (`/admin/reports`), and Audit Log (`/admin/audit-log`).

### 5. AI Assistants (Server-Side)
- **Ask Kavachh360 (`SiteAssistantWidget`)**: Multilingual (English, Hindi, Punjabi) assistant grounded in live database catalog/packages/terms, lead capture into Admin, and WhatsApp handover (`/api/ai/site-assistant`).
- **Admin Assistant**: Permission-checked predefined read-only queries and staff-reviewed drafts (`/api/ai/admin-assistant`, `/api/ai/drafts`).

---

## Database Schema

Defined in `prisma/schema.prisma` (PostgreSQL):
- **Auth & Security**: `User`, `UserSession`, `OtpChallenge`, `PasswordResetToken`, `AuditLog`
- **Customers & Sites**: `CustomerProfile`, `Site`
- **Catalog & Serialized Stock**: `Service`, `Package`, `PackageItem`, `EquipmentModel`, `EquipmentItem`, `DeviceTelemetryMock`, `Coupon`
- **Orders & Operations**: `Lead`, `Quote`, `QuoteLineItem`, `Booking`, `BookingEquipment`, `TechnicianVisit`, `DamageTheftReport`, `SupportTicket`, `TicketMessage`, `NotificationLog`, `Review`, `AIDraft`
- **Billing**: `Invoice`, `InvoiceLineItem`, `Payment`, `SecurityDeposit`

---

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure `.env`**:
   Set `DATABASE_URL` and `AUTH_SECRET` (see Environment Variables below).
3. **Push schema, generate Prisma client, and seed**:
   ```bash
   npx prisma db push
   npx prisma generate
   npm run db:seed
   ```
4. **Run development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AUTH_SECRET` | Yes (prod) | Secret key (>= 16 chars) for signing JWT sessions & OTP hashes |
| `RAZORPAY_KEY_ID` | Optional | Razorpay Key ID (falls back to test simulator when unset) |
| `RAZORPAY_KEY_SECRET` | Optional | Razorpay Key Secret |
| `RAZORPAY_WEBHOOK_SECRET` | Optional | Razorpay webhook HMAC verification secret |
| `NEXT_PUBLIC_COMPANY_NAME` | Optional | Brand name (defaults to `Kavachh360`) |
| `NEXT_PUBLIC_SITE_URL` | Optional | Base URL for SEO/reset links (defaults to `http://localhost:3000`) |
| `NEXT_PUBLIC_CITY` | Optional | Primary city (hidden when empty) |
| `NEXT_PUBLIC_SERVICE_AREA` | Optional | Service area text (hidden when empty) |
| `NEXT_PUBLIC_PHONE` | Optional | Support/dispatch phone (hidden when empty) |
| `NEXT_PUBLIC_WHATSAPP` | Optional | WhatsApp number without `+` (hidden when empty) |
| `NEXT_PUBLIC_EMAIL` | Optional | Contact email (hidden when empty) |
| `NEXT_PUBLIC_ADDRESS` | Optional | Yard/office address (hidden when empty) |
| `NEXT_PUBLIC_WORKING_HOURS` | Optional | Working hours (hidden when empty) |
| `NEXT_PUBLIC_GSTIN` | Optional | Business GSTIN (hidden when empty) |
| `NEXT_PUBLIC_GA_ID` | Optional | Google Analytics ID (loaded only after DPDP consent) |
| `OTP_WEBHOOK_URL` | Optional | Webhook for SMS/Email OTP delivery |
| `EMAIL_WEBHOOK_URL` | Optional | Webhook for transactional email & password reset delivery |
| `WHATSAPP_WEBHOOK_URL` | Optional | Webhook for WhatsApp order updates |
| `ERROR_MONITORING_WEBHOOK` | Optional | Webhook for server error reporting |

---

## Testing, Typechecking & Backups

- **Typecheck**:
  ```bash
  npx tsc --noEmit
  ```
- **Run unit & integration tests (Vitest)**:
  ```bash
  npm test
  ```
  Covers pricing & GST (`tests/pricing.test.ts`), OTP normalization/masking (`tests/coupons-and-otp.test.ts`), overlapping booking prevention (`tests/booking-overlap.test.ts`), and RBAC permissions (`tests/permissions.test.ts`).
- **Database Backups**:
  - Windows PowerShell: `.\scripts\backup-db.ps1`
  - Bash: `./scripts/backup-db.sh`

---

## Additional Documentation

- [DEPLOYMENT.md](./DEPLOYMENT.md) — Production deployment checklist
- [THIRD_PARTY_MODELS.md](./THIRD_PARTY_MODELS.md) — 3D asset licenses and attribution

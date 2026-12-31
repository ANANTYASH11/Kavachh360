# Deployment & Operations Guide

## 1. Environment Variables
Copy `.env.example` to `.env` (or configure secrets in your hosting provider's secret manager) and never commit `.env`:

- **Database**: `DATABASE_URL` (PostgreSQL 15+ with `btree_gist` extension support)
- **Auth**: `AUTH_SECRET` (32+ random characters for signing HTTP-only JWT cookies)
- **Business Config**: `NEXT_PUBLIC_COMPANY_NAME`, `NEXT_PUBLIC_CITY`, `NEXT_PUBLIC_SERVICE_AREA`, `NEXT_PUBLIC_PHONE`, `NEXT_PUBLIC_WHATSAPP`, `NEXT_PUBLIC_EMAIL`, `NEXT_PUBLIC_ADDRESS`, `NEXT_PUBLIC_SITE_URL`
- **Razorpay**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (use `rzp_test_*` keys for test mode; configure webhook URL `https://yourdomain.in/api/webhooks/razorpay` for `payment.captured`)
- **S3-Compatible Storage**: `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
- **AI Provider (Server-Side Only)**: `AI_PROVIDER` (`openai` | `gemini` | `anthropic` | `mock`), `AI_API_KEY`, `AI_MODEL`

## 2. Database Migration & Initial Seed
```bash
npx prisma migrate deploy
npx prisma generate
npm run db:seed
```
The initial migration enables `btree_gist` and creates `prevent_double_booking_equipment`, preventing two active allocations from booking the same serialized device on overlapping dates.

## 3. Daily PostgreSQL Backups
- **Linux (`cron`)**: Schedule `scripts/backup-db.sh` daily at 02:00:
  ```cron
  0 2 * * * DATABASE_URL="postgres://..." S3_BUCKET="your-bucket" /app/scripts/backup-db.sh >> /var/log/db-backup.log 2>&1
  ```
- **Windows (Task Scheduler)**: Schedule `scripts/backup-db.ps1` daily.

## 4. 3D Assets
- Place your rigged hero character GLB at `public/models/guard.glb` (keep under 3 MB, Draco/Meshopt compressed).
- Third-party 3D model licences are documented in `THIRD_PARTY_MODELS.md`.

## 5. Build, Test & Run
```bash
npm test
npm run build
npm start
```

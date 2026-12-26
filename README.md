# CampusEase

**Production-grade student lifestyle & support platform** built for students relocating to unfamiliar cities for higher education — starting with **Greater Noida, Uttar Pradesh, India** (Knowledge Park, Alpha 1/2, Delta 1/2, Jagat Farm, Pari Chowk).

![CampusEase Landing Page](docs/screenshots/01-landing.png)

## Visual Walkthrough & User Flow

All screenshots below are real captures taken directly from the running application against PostgreSQL 16 (no mockups).

### 1. Student Registration (with Academic Profile)
Students pick their **Course**, **Branch / Stream**, **Year / Semester**, and **College** during signup so the Academic Hub immediately tailors PYQs, notes, and lab manuals to them.

![CampusEase Registration with Academic Profile](docs/screenshots/02-register.png)

### 2. Student Dashboard Overview
After signing in, students land on a unified overview showing monthly spending, remaining balance, savings rate, active budget alerts, quick actions, latest stays, marketplace deals, and university announcements.

![CampusEase Student Dashboard](docs/screenshots/03-dashboard.png)

### 3. Smart Accommodation Finder (`/accommodation`)
Search and filter PGs, hostels, and shared flats by locality, college proximity, monthly rent, gender preference, food, Wi-Fi, zero brokerage, and honest verification status. Includes a Property Owner Studio (`/accommodation/owner`).

![Smart Accommodation Finder](docs/screenshots/04-accommodation.png)

### 4. Student-to-Student Marketplace & Leaving Campus Sale (`/marketplace`)
Buy, sell, rent, or give away student essentials directly with seniors. Features the **Leaving Campus Sale** filter, wishlist, negotiation enquiries, and fraud reporting.

![Student Marketplace](docs/screenshots/05-marketplace.png)

### 5. Student Relocation Assistant (`/relocation`)
Discover replacement rooms with explicit **Owner Approved** vs **Pending Owner Approval** badges, plan your move with an interactive checklist, and estimate shifting costs with the built-in moving expense calculator.

![Student Relocation Assistant](docs/screenshots/06-relocation.png)

### 6. Finance & Budget Manager (`/finance`)
Track monthly income and expenses manually (never requests banking passwords, UPI PINs, or OTPs), set category budgets with overspending alerts, analyze spending with Recharts, and export formula-safe CSV reports.

![Student Finance and Budget Manager](docs/screenshots/07-finance.png)

### 7. Academic Resource Hub (`/academics`)
Filter verified PYQs, notes, syllabus, and lab manuals by **Course**, **Branch / Stream**, **Year**, **Semester**, **Material Type**, and subject code — or click **Tailor to my course & year** to auto-apply your signup profile.

![Academic Resource Hub](docs/screenshots/08-academics.png)

### 8. Student Community & City Guide (`/community`)
Local recommendations, affordable food spots, Aqua Line metro tips, late-night printing shops, peer Q&A, upvotes, and reporting tools tailored to Greater Noida localities.

![Student Community and City Guide](docs/screenshots/09-community.png)

### 9. Admin & Moderation Console (`/admin`)
Role-protected dashboard for verifying property owners, reviewing listings, approving academic PDFs before publication, resolving user reports, suspending abusive accounts, and inspecting immutable audit logs.

![Admin and Moderation Console](docs/screenshots/10-admin.png)

---

## Features Summary
1. **Smart Accommodation Finder** (`/accommodation`) — Search/filter PGs, hostels, and shared flats, locality map overview, save favourites, enquiries, verified-stay reviews, reporting, and Property Owner Studio (`/accommodation/owner`).
2. **Student-to-Student Marketplace** (`/marketplace`) — Buy/Sell/Rent/Free + Leaving Campus Sale, wishlist, negotiation enquiries, and fraud reporting.
3. **Student Relocation Assistant** (`/relocation`) — Vacancy board, owner-approval distinction, checklist, and moving expense calculator.
4. **Student Finance & Budget Manager** (`/finance`) — Manual income/expense entries, category budgets, Recharts analytics, alerts, savings rate, and CSV export.
5. **Academic Resource Hub** (`/academics`) — Course/branch/year/semester/subject-code filtering, PDF uploads with copyright attestation, admin approval workflow, ratings, and announcements.
6. **Student Community & City Guide** (`/community`) — Local food spots, transport info, printing shops, peer Q&A, upvotes, replies, and reporting.
7. **Admin & Moderation Console** (`/admin`) — RBAC-protected governance, owner verification, listing/resource review, report triage, and audit logs.

## Tech Stack
- **Frontend:** Next.js 15 (App Router), TypeScript (strict), Tailwind CSS v4, Lucide Icons, Recharts, Sonner, next-themes
- **Backend:** Next.js Route Handlers, Prisma ORM (PostgreSQL 15+ / Supabase compatible), Zod validation
- **Security:** `scrypt` password hashing, DB-backed HttpOnly sessions, RBAC guards, rate limiting, magic-byte file upload validation, security headers, CSV formula injection protection, and Supabase RLS migration (`supabase/migrations/0001_init_rls.sql`)
- **Testing:** Vitest, React Testing Library, Playwright

## Quick Start (Local Development)
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment template and fill in your PostgreSQL connection string:
   ```bash
   cp .env.example .env
   ```
3. Run migrations and seed Greater Noida sample data:
   ```bash
   npm run db:deploy
   npm run db:seed
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.

### Seeded Local Dev Accounts
Created by `npm run db:seed` (password comes from `SEED_ADMIN_PASSWORD` or the dev fallback in `prisma/seed.ts`):
- **Admin:** `admin@campusease.local`
- **Verified Property Owner:** `owner@campusease.local`
- **Student:** `student@campusease.local`

## Documentation
- [Architecture & Plan](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [API Reference](docs/API.md)
- [Security Architecture](docs/SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT.md)

## Testing
```bash
npm run typecheck    # TypeScript strict check
npm run lint         # ESLint
npm test             # Vitest unit & component tests
npm run build        # Production build
npm run test:e2e     # Playwright E2E (against running server)
```

## Optional External Integrations
Unconfigured integrations fail honestly and cleanly without faking success:
- **Supabase Auth / Storage:** Set `AUTH_PROVIDER="supabase"`, `STORAGE_PROVIDER="supabase"`, and Supabase env vars in `.env`.
- **Resend Email:** Set `RESEND_API_KEY` and `EMAIL_FROM`. Without it, verification/reset links are never falsely marked as emailed.
- **Google Maps:** Set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (HTTP referrer restricted). Without it, the accommodation map tab displays a locality coordinate directory with direct Google Maps links.

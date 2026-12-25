# CampusEase

**Production-grade student lifestyle & support platform** built for students relocating to unfamiliar cities for higher education — starting with **Greater Noida, Uttar Pradesh, India** (Knowledge Park, Alpha 1/2, Delta 1/2, Jagat Farm, Pari Chowk).

## Features (6 Integrated Modules)
1. **Smart Accommodation Finder** (`/accommodation`) — Search/filter PGs, hostels, and shared flats by locality, college proximity, rent, gender, furnishing, food, Wi-Fi, zero brokerage, and verification status. Includes locality map overview, save favourites, enquiries, verified-stay reviews, reporting, and a **Property Owner Studio** (`/accommodation/owner`).
2. **Student-to-Student Marketplace** (`/marketplace`) — Buy, sell, rent, or give away furniture, electronics, books & lab gear with the **Leaving Campus Sale** filter, wishlist, negotiation enquiries, and fraud reporting.
3. **Student Relocation Assistant** (`/relocation`) — Announce vacating accommodation, discover replacement tenants, distinguish pending vs owner-approved transfers, interactive checklist, and moving expense calculator.
4. **Student Finance & Budget Manager** (`/finance`) — Manual income/expense entries, category budgets, Recharts analytics (budget vs actual, breakdown pie, daily trend), overspending alerts, savings rate, and formula-safe CSV export. Never requests banking passwords, UPI PINs, or OTPs.
5. **Academic Resource Hub** (`/academics`) — University/semester/subject-code search for PYQs, notes, syllabus, lab manuals, and viva banks with PDF uploads, copyright attestation, admin approval workflow, ratings, and announcements.
6. **Student Community & City Guide** (`/community`) — Local food spots, Aqua Line metro tips, printing shops, peer Q&A, upvoting, replies, and reporting.
7. **Admin & Moderation Console** (`/admin`) — Role-protected dashboard for user/owner verification, suspension, listing verification, resource approval, report triage, and immutable audit logs.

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

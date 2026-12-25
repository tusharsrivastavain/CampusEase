# CampusEase — Deployment Guide (Vercel + Supabase)

## 1. Provision Supabase Project
1. Create a Supabase PostgreSQL project.
2. Copy the **Pooled** connection string to `DATABASE_URL` and the **Direct** string to `DIRECT_URL`.
3. Push migrations:
   ```bash
   npx prisma migrate deploy
   ```
4. Apply Row Level Security policies and Storage bucket:
   Run [supabase/migrations/0001_init_rls.sql](file:///Users/tushar/CampusEase/supabase/migrations/0001_init_rls.sql) inside the Supabase SQL Editor.
5. (Optional) Seed reference localities, universities, and colleges:
   ```bash
   SEED_ADMIN_EMAIL="you@domain.com" SEED_ADMIN_PASSWORD="<strong-password>" npm run db:seed
   ```

## 2. Configure Vercel Environment Variables
Set all variables from `.env.example` in Vercel Project Settings:
- `NEXT_PUBLIC_APP_URL` — your production domain (`https://...`)
- `DATABASE_URL` and `DIRECT_URL`
- `SESSION_SECRET` — 64-char random hex string
- `AUTH_PROVIDER` (`local` or `supabase`)
- `STORAGE_PROVIDER` (`supabase` recommended on serverless Vercel because local disk is ephemeral)
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- Optional: `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`

## 3. Production Hardening Checklist
- Rotate all seeded demo accounts or remove them in production.
- Restrict `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` by HTTP referrer.
- Replace in-memory rate limiter with Redis/Upstash if running multiple serverless regions.
- Enable automated database backups in Supabase.
- Verify `/api/health` returns `200 OK` with `database: "ok"`.

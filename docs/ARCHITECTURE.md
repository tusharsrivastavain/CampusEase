# CampusEase — Architecture & Implementation Plan

## 1. Vision & Scope
CampusEase is a full-stack student lifestyle and support platform built for students relocating to unfamiliar cities for higher education, initially targeting **Greater Noida, Uttar Pradesh, India** (Knowledge Park, Alpha 1/2, Delta 1/2, Jagat Farm, Pari Chowk) with multi-city expansion built into the relational schema.

Six integrated modules:
1. **Smart Accommodation Finder** (PGs, hostels, shared flats, independent rooms, owner verification, enquiries, verified-stay reviews, map discovery)
2. **Student-to-Student Marketplace** (Buy/Sell/Rent/Free + Leaving Campus Sale, wishlist, negotiation enquiries)
3. **Student Relocation Assistant** (Vacating posts, replacement tenant discovery, clearly differentiated owner approval status, checklist, moving expense calculator)
4. **Student Finance & Budget Manager** (Monthly budgets, expense/income entries, Recharts analytics, daily average, savings %, overspending alerts, CSV export)
5. **Academic Resource Hub** (University/course/branch/semester/subject hierarchy, PYQs, notes, syllabus, lab manuals, admin approval workflow, copyright attestation, ratings, announcements)
6. **Student Community & City Guide** (Discussions, Q&A, locality recommendations, food spots, transport, essential services, college groups, moderation/anti-spam)

Plus **Authentication & Profiles**, **Unified Enquiries Inbox**, **Notifications**, and a **Role-Protected Admin & Moderation Dashboard**.

## 2. Technology Stack
| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | Next.js 15 (App Router) | SSR/RSC where beneficial + REST API route handlers |
| Language | TypeScript (strict mode + `noUncheckedIndexedAccess`) | End-to-end type safety |
| Styling & UI | Tailwind CSS v4 + accessible shadcn-style primitives + Lucide | Light & dark modes via `next-themes`, toasts via `sonner` |
| Forms & Validation | React Hook Form + Zod | Shared client/server schemas |
| Database & ORM | PostgreSQL 15+ (Supabase-compatible) + Prisma ORM | Single primary DB access layer |
| Security & RLS | Server-side RBAC + `supabase/migrations/0001_init_rls.sql` | Defense-in-depth |
| Auth Adapter | PostgreSQL DB sessions (`scrypt` + HttpOnly cookies) OR Supabase Auth | Configured via `AUTH_PROVIDER` |
| Storage Adapter | Private local dir OR Supabase Storage | Magic-byte MIME validation + UUID keys |
| Charts | Recharts | Budget vs actual, category breakdown, spending trends |
| Maps & Email | Google Maps JS API & Resend | Graceful, honest unconfigured fallback states |
| Testing | Vitest + React Testing Library + Playwright | Unit, component, E2E + security tests |

## 3. Architectural Diagram
```mermaid
flowchart TD
  Client["Browser (Mobile / Tablet / Desktop)"] --> MW["Next.js Middleware (Security Headers + Auth Redirect)"]
  MW --> RSC["App Router Pages (RSC + Client Components)"]
  MW --> API["API Route Handlers (/api/**)"]
  API --> RL["Rate Limiter & Zod Validation"]
  RL --> RBAC["Session Auth & RBAC Guards"]
  RBAC --> Services["Domain Logic + Audit Logger"]
  Services --> Prisma["Prisma ORM"]
  Prisma --> PG["PostgreSQL (Supabase or Local PG16)"]
  Services --> Storage["Storage Adapter (Supabase / Private Local Dir)"]
  Services --> Email["Email Adapter (Resend / Unconfigured Notice)"]
```

## 4. Security Design
- **Passwords**: Node `crypto.scrypt` with per-user 16-byte random salt and `timingSafeEqual` verification.
- **Sessions**: 32-byte CSPRNG opaque token in HttpOnly, `SameSite=Lax`, `Secure` (prod) cookie; only SHA-256 hash persisted in `sessions` table.
- **RBAC**: Roles stored in dedicated `user_roles` table (never mutable from profile endpoints). Admin/moderator routes check roles server-side on every request.
- **Uploads**: Extension + MIME allowlist + magic-byte signature verification (JPEG, PNG, WebP, PDF) + size cap (5 MB images / 10 MB PDFs) + UUID storage keys + `nosniff` response header.
- **Honest Verification**: Properties default to `UNVERIFIED`/`PENDING_REVIEW`; academic resources default to `PENDING` until staff approval; relocation posts explicitly show `NOT_REQUESTED` / `PENDING_OWNER_APPROVAL` / `OWNER_APPROVED`.
- **CSV Export**: Formula-injection mitigation (prefixes leading `=`, `+`, `-`, `@` with `'`).
- **Headers**: CSP-safe defaults, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS.

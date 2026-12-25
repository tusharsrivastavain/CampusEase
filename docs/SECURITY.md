# CampusEase — Security Architecture

## Controls Implemented
1. **Password Security:** Node `crypto.scrypt` with random 16-byte salt and `crypto.timingSafeEqual` verification.
2. **Session Management:** 32-byte CSPRNG tokens delivered via `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookies. Only SHA-256 hashes are stored in `sessions`. Password reset revokes all active sessions.
3. **Role-Based Access Control:** Separate `user_roles` table; self-registration strictly allows only `STUDENT` or `PROPERTY_OWNER`. Profile `PATCH` ignores `roles`, `ownerVerified`, `emailVerified`, and `status`. Admin/moderator endpoints call `requireRole()` server-side.
4. **PostgreSQL Row Level Security:** Complete Supabase-ready RLS policies in `supabase/migrations/0001_init_rls.sql`.
5. **Input Validation:** Strict Zod schemas on every mutating route; safe redirect validation (`getSafeRedirectPath`); URL protocol allowlisting (`sanitizeExternalUrl`).
6. **File Upload Security:** Magic-byte detection (JPEG, PNG, WebP, PDF), MIME match verification, extension allowlist, size limits (5 MB images, 10 MB PDFs), UUID storage keys outside `public/`, and `X-Content-Type-Options: nosniff`.
7. **Rate Limiting:** Sliding-window per-IP limiter on auth, enquiries, uploads, posts, and reports. *(For multi-instance production deployments, back this with Redis/Upstash.)*
8. **CSV Injection Protection:** Leading `=`, `+`, `-`, `@`, `\t`, `\r` neutralized before CSV export.
9. **HTTP Security Headers:** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS, and `poweredByHeader: false`.
10. **Audit Logging:** Critical auth and admin moderation events written to `audit_logs`.

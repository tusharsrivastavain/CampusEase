# CampusEase — API Reference

All API responses use the envelope `{ ok: true, data: ... }` or `{ ok: false, error: { code, message, fields? } }`.

## Health & Reference
- `GET /api/health` — Database health and external integration status.
- `GET /api/reference?cityId=` — Cities, localities, universities, colleges, academic subjects.

## Authentication & Profile
- `POST /api/auth/register` — Register `STUDENT` or `PROPERTY_OWNER` (admin self-registration disallowed).
- `POST /api/auth/login` — Authenticate and set HttpOnly DB session cookie.
- `POST /api/auth/logout` — Revoke DB session and clear cookie.
- `GET /api/auth/me` — Current authenticated user or `null`.
- `POST /api/auth/verify-email` — Consume CSPRNG email verification token.
- `POST /api/auth/forgot-password` — Neutral password reset request.
- `POST /api/auth/reset-password` — Reset password & revoke all active sessions.
- `GET / PATCH /api/profile` — Read/update allowed profile fields (cannot self-modify roles or verification).

## Core Modules
- `GET / POST /api/properties` — Filtered paginated search / owner create listing.
- `GET / PATCH / DELETE /api/properties/[id]` — Detail, pause/resume, edit, delete.
- `POST /api/properties/[id]/enquiries` — Send enquiry + notify owner.
- `POST /api/properties/[id]/reviews` — Upsert review (honest `stayVerified` flag).
- `GET / POST /api/marketplace` — Filter (including `leavingCampus=true`) / create item.
- `GET / PATCH / DELETE /api/marketplace/[id]` — Detail, update status, delete.
- `POST /api/marketplace/[id]/enquiries` — Send negotiation enquiry.
- `GET / POST /api/saved` — Toggle wishlist/favourite listing.
- `GET / POST /api/relocation` — List / post vacating room transfer.
- `GET / PATCH / DELETE /api/relocation/[id]` — Detail / update / delete.
- `GET /api/finance/summary?year=&month=` — Monthly totals, breakdown, trend, alerts.
- `GET / POST /api/finance/budgets` — List / upsert monthly category budget.
- `GET / POST /api/finance/expenses` — List / add income or expense (fires budget alert notifications).
- `DELETE /api/finance/expenses/[id]` — Delete own transaction.
- `GET /api/finance/export?year=&month=` — Formula-safe CSV export.
- `GET / POST /api/academics/resources` — Search verified resources / upload (starts `PENDING`).
- `POST /api/academics/resources/[id]/rate` — Rate verified resource.
- `GET /api/academics/resources/[id]/download` — Increment counter & redirect to file.
- `GET / POST /api/academics/announcements` — List / staff create announcements.
- `GET / POST /api/community/posts` — Search / create post.
- `GET / POST / DELETE /api/community/posts/[id]` — Thread detail, upvote, soft-remove.
- `POST /api/community/posts/[id]/comments` — Add comment.
- `GET / PATCH /api/messages` — List / reply to property & marketplace enquiries.
- `GET / PATCH /api/notifications` — List / mark notifications read.
- `POST /api/reports` — Submit moderation report.
- `POST /api/uploads` & `GET /api/uploads/[id]` — Validated file upload & safe serving.

## Admin & Moderation (`ADMIN` / `MODERATOR` RBAC enforced)
- `GET /api/admin/overview`
- `GET / PATCH /api/admin/users` (mutations `ADMIN` only)
- `GET / PATCH /api/admin/properties`
- `GET / PATCH /api/admin/marketplace`
- `GET / PATCH /api/admin/resources`
- `GET / PATCH /api/admin/reports`
- `POST /api/admin/reference` (`ADMIN` only)
- `GET /api/admin/audit-logs` (`ADMIN` only)

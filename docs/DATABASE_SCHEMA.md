# CampusEase — Database Schema Documentation

All models are defined in [schema.prisma](file:///Users/tushar/CampusEase/prisma/schema.prisma) and protected by Row Level Security policies in [0001_init_rls.sql](file:///Users/tushar/CampusEase/supabase/migrations/0001_init_rls.sql).

## Table Groups
1. **Reference Data**: `cities`, `localities`, `universities`, `colleges`
2. **Identity & Security**: `profiles`, `user_roles`, `sessions`, `auth_tokens`, `uploaded_files`
3. **Accommodation (Module A)**: `properties`, `property_images`, `property_amenities`, `property_enquiries`, `property_reviews`
4. **Marketplace (Module B)**: `marketplace_items`, `marketplace_images`, `marketplace_enquiries`, `saved_listings`
5. **Relocation (Module C)**: `relocation_posts`
6. **Finance (Module D)**: `budgets`, `expenses`
7. **Academics (Module E)**: `academic_subjects`, `academic_resources`, `resource_ratings`, `academic_announcements`
8. **Community (Module F)**: `community_posts`, `community_comments`
9. **Governance**: `user_reports`, `notifications`, `moderation_actions`, `audit_logs`

## Key Constraints & Indexes
- `user_roles` unique on `(user_id, role)` to prevent duplicate role grants.
- `budgets` unique on `(user_id, year, month, category)`.
- `saved_listings` unique on `(user_id, target_type, target_id)`.
- `property_reviews` unique on `(property_id, author_id)`.
- `resource_ratings` unique on `(resource_id, user_id)`.
- `academic_subjects` unique on `(university_id, subject_code)`.
- `localities` unique on `(city_id, slug)`.
- Composite indexes on status, city/locality, rent, category, user/date for fast filtered pagination.

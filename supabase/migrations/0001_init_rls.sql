-- =============================================================================
-- CampusEase — Supabase Row Level Security (RLS) & Storage Policies
-- Apply this AFTER running Prisma schema migrations on your Supabase Postgres DB.
-- =============================================================================

-- Helper: resolve the authenticated Supabase user to a CampusEase profile.id
CREATE OR REPLACE FUNCTION public.campusease_current_profile_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.profiles WHERE supabase_user_id = auth.uid()::text LIMIT 1;
$$;

-- Helper: check if the authenticated user holds a specific role
CREATE OR REPLACE FUNCTION public.campusease_has_role(target_role text)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE p.supabase_user_id = auth.uid()::text
      AND p.status = 'ACTIVE'
      AND ur.role::text = target_role
  );
$$;

CREATE OR REPLACE FUNCTION public.campusease_is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.campusease_has_role('ADMIN') OR public.campusease_has_role('MODERATOR');
$$;

-- =============================================================================
-- Enable RLS on all tables
-- =============================================================================
ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.localities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploaded_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_amenities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.relocation_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- Reference Data (public read, admin write)
-- =============================================================================
CREATE POLICY "cities_read_all" ON public.cities FOR SELECT USING (true);
CREATE POLICY "cities_admin_write" ON public.cities FOR ALL USING (public.campusease_has_role('ADMIN'));

CREATE POLICY "localities_read_all" ON public.localities FOR SELECT USING (true);
CREATE POLICY "localities_admin_write" ON public.localities FOR ALL USING (public.campusease_has_role('ADMIN'));

CREATE POLICY "universities_read_all" ON public.universities FOR SELECT USING (true);
CREATE POLICY "universities_admin_write" ON public.universities FOR ALL USING (public.campusease_has_role('ADMIN'));

CREATE POLICY "colleges_read_all" ON public.colleges FOR SELECT USING (true);
CREATE POLICY "colleges_admin_write" ON public.colleges FOR ALL USING (public.campusease_has_role('ADMIN'));

-- =============================================================================
-- Profiles & User Roles (never allow self role escalation)
-- =============================================================================
CREATE POLICY "profiles_read_own_or_staff" ON public.profiles
  FOR SELECT USING (
    id = public.campusease_current_profile_id() OR public.campusease_is_staff()
  );

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (id = public.campusease_current_profile_id())
  WITH CHECK (
    id = public.campusease_current_profile_id()
    AND owner_verified = (SELECT owner_verified FROM public.profiles WHERE id = public.campusease_current_profile_id())
    AND status = (SELECT status FROM public.profiles WHERE id = public.campusease_current_profile_id())
  );

CREATE POLICY "user_roles_read_own_or_staff" ON public.user_roles
  FOR SELECT USING (
    user_id = public.campusease_current_profile_id() OR public.campusease_is_staff()
  );

CREATE POLICY "user_roles_admin_only" ON public.user_roles
  FOR ALL USING (public.campusease_has_role('ADMIN'));

-- Server-only sensitive auth tables (deny all anon/auth client access)
CREATE POLICY "sessions_deny_all" ON public.sessions FOR ALL USING (false);
CREATE POLICY "auth_tokens_deny_all" ON public.auth_tokens FOR ALL USING (false);

-- =============================================================================
-- Properties & Enquiries
-- =============================================================================
CREATE POLICY "properties_public_read" ON public.properties
  FOR SELECT USING (
    status = 'ACTIVE'
    OR owner_id = public.campusease_current_profile_id()
    OR public.campusease_is_staff()
  );

CREATE POLICY "properties_owner_insert" ON public.properties
  FOR INSERT WITH CHECK (
    owner_id = public.campusease_current_profile_id()
    AND verification_status = 'UNVERIFIED'
    AND (public.campusease_has_role('PROPERTY_OWNER') OR public.campusease_has_role('ADMIN'))
  );

CREATE POLICY "properties_owner_update" ON public.properties
  FOR UPDATE USING (
    owner_id = public.campusease_current_profile_id() OR public.campusease_is_staff()
  );

CREATE POLICY "properties_owner_delete" ON public.properties
  FOR DELETE USING (
    owner_id = public.campusease_current_profile_id() OR public.campusease_has_role('ADMIN')
  );

CREATE POLICY "property_images_read" ON public.property_images FOR SELECT USING (true);
CREATE POLICY "property_amenities_read" ON public.property_amenities FOR SELECT USING (true);

CREATE POLICY "property_enquiries_participants" ON public.property_enquiries
  FOR SELECT USING (
    sender_id = public.campusease_current_profile_id()
    OR EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_id AND p.owner_id = public.campusease_current_profile_id()
    )
    OR public.campusease_is_staff()
  );

CREATE POLICY "property_enquiries_insert" ON public.property_enquiries
  FOR INSERT WITH CHECK (sender_id = public.campusease_current_profile_id());

CREATE POLICY "property_reviews_read" ON public.property_reviews FOR SELECT USING (true);
CREATE POLICY "property_reviews_insert" ON public.property_reviews
  FOR INSERT WITH CHECK (author_id = public.campusease_current_profile_id());

-- =============================================================================
-- Marketplace & Saved Listings
-- =============================================================================
CREATE POLICY "marketplace_read" ON public.marketplace_items
  FOR SELECT USING (
    status IN ('ACTIVE', 'SOLD', 'RENTED')
    OR seller_id = public.campusease_current_profile_id()
    OR public.campusease_is_staff()
  );

CREATE POLICY "marketplace_insert_own" ON public.marketplace_items
  FOR INSERT WITH CHECK (seller_id = public.campusease_current_profile_id());

CREATE POLICY "marketplace_update_own_or_staff" ON public.marketplace_items
  FOR UPDATE USING (
    seller_id = public.campusease_current_profile_id() OR public.campusease_is_staff()
  );

CREATE POLICY "marketplace_delete_own_or_staff" ON public.marketplace_items
  FOR DELETE USING (
    seller_id = public.campusease_current_profile_id() OR public.campusease_is_staff()
  );

CREATE POLICY "marketplace_images_read" ON public.marketplace_images FOR SELECT USING (true);

CREATE POLICY "marketplace_enquiries_participants" ON public.marketplace_enquiries
  FOR SELECT USING (
    sender_id = public.campusease_current_profile_id()
    OR EXISTS (
      SELECT 1 FROM public.marketplace_items m
      WHERE m.id = item_id AND m.seller_id = public.campusease_current_profile_id()
    )
    OR public.campusease_is_staff()
  );

CREATE POLICY "marketplace_enquiries_insert" ON public.marketplace_enquiries
  FOR INSERT WITH CHECK (sender_id = public.campusease_current_profile_id());

CREATE POLICY "saved_listings_own_only" ON public.saved_listings
  FOR ALL USING (user_id = public.campusease_current_profile_id())
  WITH CHECK (user_id = public.campusease_current_profile_id());

-- =============================================================================
-- Relocation Assistant
-- =============================================================================
CREATE POLICY "relocation_read" ON public.relocation_posts
  FOR SELECT USING (
    status = 'ACTIVE'
    OR author_id = public.campusease_current_profile_id()
    OR public.campusease_is_staff()
  );

CREATE POLICY "relocation_insert_own" ON public.relocation_posts
  FOR INSERT WITH CHECK (author_id = public.campusease_current_profile_id());

CREATE POLICY "relocation_update_own_or_staff" ON public.relocation_posts
  FOR UPDATE USING (
    author_id = public.campusease_current_profile_id() OR public.campusease_is_staff()
  );

-- =============================================================================
-- Finance & Budgets (STRICTLY PRIVATE per user)
-- =============================================================================
CREATE POLICY "budgets_own_only" ON public.budgets
  FOR ALL USING (user_id = public.campusease_current_profile_id())
  WITH CHECK (user_id = public.campusease_current_profile_id());

CREATE POLICY "expenses_own_only" ON public.expenses
  FOR ALL USING (user_id = public.campusease_current_profile_id())
  WITH CHECK (user_id = public.campusease_current_profile_id());

-- =============================================================================
-- Academic Resource Hub
-- =============================================================================
CREATE POLICY "subjects_read_all" ON public.academic_subjects FOR SELECT USING (true);
CREATE POLICY "subjects_staff_write" ON public.academic_subjects FOR ALL USING (public.campusease_is_staff());

CREATE POLICY "resources_read_verified_or_own" ON public.academic_resources
  FOR SELECT USING (
    verification_status = 'VERIFIED'
    OR uploader_id = public.campusease_current_profile_id()
    OR public.campusease_is_staff()
  );

CREATE POLICY "resources_insert_pending" ON public.academic_resources
  FOR INSERT WITH CHECK (
    uploader_id = public.campusease_current_profile_id()
    AND verification_status = 'PENDING'
  );

CREATE POLICY "resources_staff_moderate" ON public.academic_resources
  FOR UPDATE USING (public.campusease_is_staff());

CREATE POLICY "resource_ratings_read" ON public.resource_ratings FOR SELECT USING (true);
CREATE POLICY "resource_ratings_own" ON public.resource_ratings
  FOR ALL USING (user_id = public.campusease_current_profile_id())
  WITH CHECK (user_id = public.campusease_current_profile_id());

CREATE POLICY "announcements_read" ON public.academic_announcements FOR SELECT USING (true);
CREATE POLICY "announcements_staff_write" ON public.academic_announcements FOR ALL USING (public.campusease_is_staff());

-- =============================================================================
-- Community & Governance
-- =============================================================================
CREATE POLICY "community_posts_read" ON public.community_posts
  FOR SELECT USING (
    status = 'ACTIVE'
    OR author_id = public.campusease_current_profile_id()
    OR public.campusease_is_staff()
  );

CREATE POLICY "community_posts_insert_own" ON public.community_posts
  FOR INSERT WITH CHECK (author_id = public.campusease_current_profile_id());

CREATE POLICY "community_comments_read" ON public.community_comments
  FOR SELECT USING (status = 'ACTIVE' OR public.campusease_is_staff());

CREATE POLICY "community_comments_insert_own" ON public.community_comments
  FOR INSERT WITH CHECK (author_id = public.campusease_current_profile_id());

CREATE POLICY "reports_insert_own" ON public.user_reports
  FOR INSERT WITH CHECK (reporter_id = public.campusease_current_profile_id());

CREATE POLICY "reports_read_own_or_staff" ON public.user_reports
  FOR SELECT USING (
    reporter_id = public.campusease_current_profile_id() OR public.campusease_is_staff()
  );

CREATE POLICY "reports_staff_update" ON public.user_reports
  FOR UPDATE USING (public.campusease_is_staff());

CREATE POLICY "notifications_own_only" ON public.notifications
  FOR SELECT USING (user_id = public.campusease_current_profile_id());

CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE USING (user_id = public.campusease_current_profile_id());

CREATE POLICY "moderation_actions_staff_only" ON public.moderation_actions
  FOR ALL USING (public.campusease_is_staff());

CREATE POLICY "audit_logs_admin_read_only" ON public.audit_logs
  FOR SELECT USING (public.campusease_has_role('ADMIN'));

CREATE POLICY "uploaded_files_read" ON public.uploaded_files
  FOR SELECT USING (
    is_public = true
    OR owner_id = public.campusease_current_profile_id()
    OR public.campusease_is_staff()
  );

-- =============================================================================
-- Supabase Storage bucket (run once in Supabase Dashboard / CLI)
-- =============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'campusease-uploads',
  'campusease-uploads',
  false,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

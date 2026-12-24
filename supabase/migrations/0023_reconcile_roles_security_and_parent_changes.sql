-- ============================================================================
-- 0023: Reconcile Roles, Security Policies, RPCs & Parent Change Requests
-- ----------------------------------------------------------------------------
-- Idempotent forward migration that reconciles drift between
-- supabase/migrations/ (0001..0022) and database-migrations/ (001..013):
--   1. Aligns profiles_role_check and adds disabled_at + missing indexes.
--   2. Closes self-elevation loopholes on profiles INSERT/UPDATE RLS.
--   3. Unifies is_staff(), is_admin(), is_super_admin(), is_parent_of(),
--      has_permission(), and can_*() helpers (all check disabled_at IS NULL
--      and recognize coach/captain/admin/super_admin consistently).
--   4. Enforces can_promote_belts() at the DB level when students.belt changes.
--   5. Fixes bulk_mark_attendance() ON CONFLICT handling (split null/non-null
--      session_id to match real constraints), admin_create_staff_user(),
--      admin_delete_user(), change_user_role(), and linking_audit RPCs
--      (action column, students.name lookup, 'manual_link_created').
--   6. Fixes parent_change_requests bugs from 013 (partial unique index only
--      for pending rows, DATE casting for dob, NULL-safe comparison) and adds
--      get_all_change_requests() for the Admin Panel review queue.
--   7. Tightens EXECUTE privileges on SECURITY DEFINER RPCs (revoke PUBLIC,
--      anon; grant authenticated).
--
-- Safe to run multiple times against an existing project.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. PROFILES SCHEMA, ROLE CONSTRAINT & INDEXES
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS disabled_at TIMESTAMPTZ DEFAULT NULL;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('coach', 'captain', 'senior_player', 'parent', 'admin', 'super_admin'));

CREATE INDEX IF NOT EXISTS idx_profiles_role
  ON public.profiles(role);

CREATE INDEX IF NOT EXISTS idx_profiles_disabled_at
  ON public.profiles(disabled_at)
  WHERE disabled_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.parent_students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(parent_id, student_id)
);

-- Safely backfill any legacy profiles.student_id links if column still exists.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name = 'student_id'
  ) THEN
    INSERT INTO public.parent_students (parent_id, student_id)
    SELECT p.id, p.student_id
    FROM public.profiles p
    JOIN public.students s ON s.id = p.student_id
    WHERE p.role = 'parent'
      AND p.student_id IS NOT NULL
    ON CONFLICT (parent_id, student_id) DO NOTHING;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_parent_students_parent_id
  ON public.parent_students(parent_id);

CREATE INDEX IF NOT EXISTS idx_parent_students_student_id
  ON public.parent_students(student_id);

CREATE INDEX IF NOT EXISTS idx_attendance_date_session
  ON public.attendance(date, session_id)
  WHERE session_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_attendance_date_general
  ON public.attendance(date)
  WHERE session_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_students_active
  ON public.students(id, name, admission_id, belt, grade)
  WHERE left_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_students_former
  ON public.students(id, name, admission_id, left_at)
  WHERE left_at IS NOT NULL;

-- Ensure user_permissions table exists.
CREATE TABLE IF NOT EXISTS public.user_permissions (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  can_mark_attendance BOOLEAN NOT NULL DEFAULT false,
  can_manage_students BOOLEAN NOT NULL DEFAULT false,
  can_add_achievements BOOLEAN NOT NULL DEFAULT false,
  can_register_tournaments BOOLEAN NOT NULL DEFAULT false,
  can_promote_belts BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 2. UNIFIED ROLE & PERMISSION HELPERS (SECURITY DEFINER, flat, no recursion)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.role FROM public.profiles p WHERE p.id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_disabled_at()
RETURNS TIMESTAMPTZ
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.disabled_at FROM public.profiles p WHERE p.id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role IN ('coach', 'captain', 'admin', 'super_admin')
      AND p.disabled_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role IN ('admin', 'super_admin')
      AND p.disabled_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'super_admin'
      AND p.disabled_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_last_super_admin(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = p_user_id AND role = 'super_admin' AND disabled_at IS NULL
    )
    AND (
      SELECT COUNT(*) FROM public.profiles
      WHERE role = 'super_admin' AND disabled_at IS NULL
    ) = 1;
$$;

CREATE OR REPLACE FUNCTION public.is_parent_of(student_id_to_check UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.parent_students ps
    JOIN public.profiles p ON p.id = ps.parent_id
    WHERE ps.parent_id = auth.uid()
      AND ps.student_id = student_id_to_check
      AND p.role = 'parent'
      AND p.disabled_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission(perm_name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    CASE
      WHEN public.is_staff() THEN TRUE
      WHEN EXISTS (
        SELECT 1
        FROM public.profiles p
        JOIN public.user_permissions up ON up.user_id = p.id
        WHERE p.id = auth.uid()
          AND p.role = 'senior_player'
          AND p.disabled_at IS NULL
          AND (
            (perm_name = 'can_mark_attendance' AND up.can_mark_attendance = true) OR
            (perm_name = 'can_manage_students' AND up.can_manage_students = true) OR
            (perm_name = 'can_add_achievements' AND up.can_add_achievements = true) OR
            (perm_name = 'can_register_tournaments' AND up.can_register_tournaments = true) OR
            (perm_name = 'can_promote_belts' AND up.can_promote_belts = true)
          )
      ) THEN TRUE
      ELSE FALSE
    END;
$$;

-- Single-source wrappers so existing policies calling can_*() stay consistent
-- with admin / super_admin and disabled_at checks.
CREATE OR REPLACE FUNCTION public.can_mark_attendance()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_permission('can_mark_attendance');
$$;

CREATE OR REPLACE FUNCTION public.can_manage_students()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_permission('can_manage_students');
$$;

CREATE OR REPLACE FUNCTION public.can_add_achievements()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_permission('can_add_achievements');
$$;

CREATE OR REPLACE FUNCTION public.can_register_tournaments()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_permission('can_register_tournaments');
$$;

CREATE OR REPLACE FUNCTION public.can_promote_belts()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_permission('can_promote_belts');
$$;

-- Guard belt updates server-side for senior players without can_promote_belts.
CREATE OR REPLACE FUNCTION public.enforce_belt_promotion_permission()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.belt IS DISTINCT FROM OLD.belt
     AND auth.uid() IS NOT NULL
     AND NOT public.can_promote_belts() THEN
    RAISE EXCEPTION 'Permission denied: can_promote_belts is required to change belt rank';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_belt_promotion_permission ON public.students;
CREATE TRIGGER trg_enforce_belt_promotion_permission
  BEFORE UPDATE OF belt ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_belt_promotion_permission();

-- ============================================================================
-- 3. HARDEN RLS POLICIES (close self-elevation & deprecated auth.role() uses)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_permissions ENABLE ROW LEVEL SECURITY;

-- Self-service signup may ONLY insert a 'parent' profile for the caller's UID.
DROP POLICY IF EXISTS "Users can create their own profile" ON public.profiles;
CREATE POLICY "Users can create their own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = id
    AND role = 'parent'
    AND disabled_at IS NULL
  );

-- Users editing their own profile cannot change role or disabled_at.
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK (
    (SELECT auth.uid()) = id
    AND role = public.current_user_role()
    AND disabled_at IS NOT DISTINCT FROM public.current_user_disabled_at()
  );

DROP POLICY IF EXISTS "Staff can view all profiles" ON public.profiles;
CREATE POLICY "Staff can view all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (public.is_staff() OR id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Staff can update all profiles" ON public.profiles;
CREATE POLICY "Staff can update all profiles"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- Parent-student junction table RLS.
DROP POLICY IF EXISTS "Staff can manage parent-student links" ON public.parent_students;
DROP POLICY IF EXISTS "Staff can manage parent links" ON public.parent_students;
CREATE POLICY "Staff can manage parent links"
  ON public.parent_students FOR ALL
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Parents can view their own links" ON public.parent_students;
CREATE POLICY "Parents can view their own links"
  ON public.parent_students FOR SELECT
  TO authenticated
  USING (parent_id = (SELECT auth.uid()));

-- user_permissions RLS.
DROP POLICY IF EXISTS "Staff can manage permissions" ON public.user_permissions;
CREATE POLICY "Staff can manage permissions"
  ON public.user_permissions FOR ALL
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Users can view own permissions" ON public.user_permissions;
CREATE POLICY "Users can view own permissions"
  ON public.user_permissions FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Remove overly broad SELECT on linking_codes if present (redeem_linking_code
-- is SECURITY DEFINER and validates hashes server-side).
DO $$
BEGIN
  IF to_regclass('public.linking_codes') IS NOT NULL THEN
    ALTER TABLE public.linking_codes ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Parents can redeem codes (read-only during redemption)" ON public.linking_codes;
    DROP POLICY IF EXISTS "Staff can manage all linking codes" ON public.linking_codes;
    CREATE POLICY "Staff can manage all linking codes"
      ON public.linking_codes FOR ALL
      TO authenticated
      USING (public.is_staff())
      WITH CHECK (public.is_staff());
  END IF;
END;
$$;

-- Consistent domain table write policies via can_*() wrappers.
DROP POLICY IF EXISTS "Staff can manage all students" ON public.students;
DROP POLICY IF EXISTS "Authorized users can add students" ON public.students;
DROP POLICY IF EXISTS "Authorized users can update students" ON public.students;
DROP POLICY IF EXISTS "Authorized users can delete students" ON public.students;
CREATE POLICY "Staff can manage all students"
  ON public.students FOR ALL
  TO authenticated
  USING (public.can_manage_students())
  WITH CHECK (public.can_manage_students());

DROP POLICY IF EXISTS "Staff can manage all attendance" ON public.attendance;
DROP POLICY IF EXISTS "Authorized users can mark attendance" ON public.attendance;
DROP POLICY IF EXISTS "Authorized users can update attendance" ON public.attendance;
DROP POLICY IF EXISTS "Authorized users can delete attendance" ON public.attendance;
CREATE POLICY "Staff can manage all attendance"
  ON public.attendance FOR ALL
  TO authenticated
  USING (public.can_mark_attendance())
  WITH CHECK (public.can_mark_attendance());

DROP POLICY IF EXISTS "Staff can manage all achievements" ON public.achievements;
DROP POLICY IF EXISTS "Authorized users can add achievements" ON public.achievements;
DROP POLICY IF EXISTS "Authorized users can update achievements" ON public.achievements;
DROP POLICY IF EXISTS "Authorized users can delete achievements" ON public.achievements;
CREATE POLICY "Staff can manage all achievements"
  ON public.achievements FOR ALL
  TO authenticated
  USING (public.can_add_achievements())
  WITH CHECK (public.can_add_achievements());

DROP POLICY IF EXISTS "Staff can manage event registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Authorized users can register for tournaments" ON public.event_registrations;
DROP POLICY IF EXISTS "Authorized users can update registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Authorized users can delete registrations" ON public.event_registrations;
CREATE POLICY "Staff can manage event registrations"
  ON public.event_registrations FOR ALL
  TO authenticated
  USING (public.can_register_tournaments())
  WITH CHECK (public.can_register_tournaments());

DROP POLICY IF EXISTS "Staff can manage tournaments" ON public.tournaments;
CREATE POLICY "Staff can manage tournaments"
  ON public.tournaments FOR ALL
  TO authenticated
  USING (public.can_register_tournaments())
  WITH CHECK (public.can_register_tournaments());

DROP POLICY IF EXISTS "Staff can manage tournament series" ON public.tournament_series;
CREATE POLICY "Staff can manage tournament series"
  ON public.tournament_series FOR ALL
  TO authenticated
  USING (public.can_register_tournaments())
  WITH CHECK (public.can_register_tournaments());

DROP POLICY IF EXISTS "Staff can manage tournament events" ON public.tournament_events;
CREATE POLICY "Staff can manage tournament events"
  ON public.tournament_events FOR ALL
  TO authenticated
  USING (public.can_register_tournaments())
  WITH CHECK (public.can_register_tournaments());

-- ============================================================================
-- 4. FIX bulk_mark_attendance (split null/non-null session_id ON CONFLICT)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.bulk_mark_attendance(
  attendance_records JSONB
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.can_mark_attendance() THEN
    RAISE EXCEPTION 'Permission denied: User does not have can_mark_attendance permission';
  END IF;

  -- Session-specific marks match UNIQUE(student_id, date, session_id).
  INSERT INTO public.attendance (student_id, date, session_id, status, marked_by, notes)
  SELECT
    (record->>'student_id')::uuid,
    (record->>'date')::date,
    NULLIF((record->>'session_id')::text, '')::uuid,
    (record->>'status')::text,
    NULLIF((record->>'marked_by')::text, '')::uuid,
    NULLIF((record->>'notes')::text, '')
  FROM jsonb_array_elements(attendance_records) AS record
  WHERE NULLIF((record->>'session_id')::text, '') IS NOT NULL
  ON CONFLICT (student_id, date, session_id)
  DO UPDATE SET
    status = EXCLUDED.status,
    marked_by = EXCLUDED.marked_by,
    notes = EXCLUDED.notes;

  -- General (session_id IS NULL) marks match idx_attendance_general_unique.
  INSERT INTO public.attendance (student_id, date, session_id, status, marked_by, notes)
  SELECT
    (record->>'student_id')::uuid,
    (record->>'date')::date,
    NULL::uuid,
    (record->>'status')::text,
    NULLIF((record->>'marked_by')::text, '')::uuid,
    NULLIF((record->>'notes')::text, '')
  FROM jsonb_array_elements(attendance_records) AS record
  WHERE NULLIF((record->>'session_id')::text, '') IS NULL
  ON CONFLICT (student_id, date) WHERE session_id IS NULL
  DO UPDATE SET
    status = EXCLUDED.status,
    marked_by = EXCLUDED.marked_by,
    notes = EXCLUDED.notes;
END;
$$;

-- ============================================================================
-- 5. FIX STAFF & ADMIN RPCS (admin_create_staff_user, admin_delete_user,
--    change_user_role, linking_audit functions)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_create_staff_user(
  user_email TEXT,
  user_name TEXT,
  user_role TEXT,
  user_permissions JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_user_id UUID;
  clean_email TEXT := lower(trim(user_email));
  temp_password TEXT := '000000';
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Only staff members can create staff accounts';
  END IF;

  IF clean_email IS NULL OR clean_email = '' THEN
    RAISE EXCEPTION 'A valid email address is required';
  END IF;

  IF user_role NOT IN ('coach', 'captain', 'senior_player') THEN
    RAISE EXCEPTION 'Invalid role. Must be coach, captain, or senior_player';
  END IF;

  IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = clean_email) THEN
    RAISE EXCEPTION 'An account with this email already exists';
  END IF;

  IF to_regprocedure('supabase_admin_create_user(jsonb)') IS NOT NULL THEN
    SELECT supabase_admin_create_user(jsonb_build_object(
      'email', clean_email,
      'password', temp_password,
      'email_confirm', true,
      'user_metadata', jsonb_build_object(
        'role', user_role,
        'name', trim(user_name),
        'must_change_password', true
      )
    )) INTO new_user_id;
  ELSE
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, recovery_sent_at, last_sign_in_at,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      gen_random_uuid(),
      'authenticated',
      'authenticated',
      clean_email,
      extensions.crypt(temp_password, extensions.gen_salt('bf')),
      NOW(), NOW(), NOW(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('role', user_role, 'name', trim(user_name), 'must_change_password', true),
      NOW(), NOW(), '', '', '', ''
    )
    RETURNING id INTO new_user_id;

    INSERT INTO auth.identities (
      provider_id, user_id, identity_data, provider,
      last_sign_in_at, created_at, updated_at
    ) VALUES (
      clean_email,
      new_user_id,
      jsonb_build_object('sub', new_user_id::text, 'email', clean_email, 'email_verified', true),
      'email',
      NOW(), NOW(), NOW()
    );
  END IF;

  -- Force the exact requested role even if an auth trigger inserted 'coach' or 'parent'.
  INSERT INTO public.profiles (id, role, name)
  VALUES (new_user_id, user_role, trim(user_name))
  ON CONFLICT (id) DO UPDATE
  SET role = EXCLUDED.role,
      name = EXCLUDED.name,
      updated_at = NOW();

  IF user_role = 'senior_player' THEN
    INSERT INTO public.user_permissions (
      user_id,
      can_mark_attendance,
      can_manage_students,
      can_add_achievements,
      can_register_tournaments,
      can_promote_belts
    ) VALUES (
      new_user_id,
      COALESCE((user_permissions->>'can_mark_attendance')::boolean, false),
      COALESCE((user_permissions->>'can_manage_students')::boolean, false),
      COALESCE((user_permissions->>'can_add_achievements')::boolean, false),
      COALESCE((user_permissions->>'can_register_tournaments')::boolean, false),
      COALESCE((user_permissions->>'can_promote_belts')::boolean, false)
    )
    ON CONFLICT (user_id) DO UPDATE
    SET can_mark_attendance = EXCLUDED.can_mark_attendance,
        can_manage_students = EXCLUDED.can_manage_students,
        can_add_achievements = EXCLUDED.can_add_achievements,
        can_register_tournaments = EXCLUDED.can_register_tournaments,
        can_promote_belts = EXCLUDED.can_promote_belts,
        updated_at = NOW();
  END IF;

  RETURN jsonb_build_object(
    'user_id', new_user_id,
    'email', clean_email,
    'temporary_password', temp_password,
    'role', user_role
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_user(target_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target_role TEXT;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Only staff members can delete users';
  END IF;

  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'You cannot delete your own account';
  END IF;

  SELECT role INTO v_target_role FROM public.profiles WHERE id = target_user_id;

  IF v_target_role IN ('admin', 'super_admin') AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Only super admins can delete admin accounts';
  END IF;

  IF public.is_last_super_admin(target_user_id) THEN
    RAISE EXCEPTION 'Cannot delete the last super admin';
  END IF;

  DELETE FROM public.user_permissions WHERE user_id = target_user_id;
  DELETE FROM public.profiles WHERE id = target_user_id;
  DELETE FROM auth.users WHERE id = target_user_id;

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.change_user_role(
  p_user_id UUID,
  p_new_role TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_role TEXT;
  v_full_name TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can change user roles';
  END IF;

  IF p_new_role NOT IN ('coach', 'captain', 'senior_player', 'parent') THEN
    RAISE EXCEPTION 'Invalid role. Must be coach, captain, senior_player, or parent';
  END IF;

  SELECT p.role, COALESCE(p.name, u.email)
  INTO v_current_role, v_full_name
  FROM public.profiles p
  LEFT JOIN auth.users u ON p.id = u.id
  WHERE p.id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  IF v_current_role IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Use revoke_admin to change admin roles';
  END IF;

  IF v_current_role = p_new_role THEN
    RETURN jsonb_build_object(
      'success', true,
      'message', format('%s already has the %s role', v_full_name, p_new_role)
    );
  END IF;

  UPDATE public.profiles
  SET role = p_new_role, updated_at = NOW()
  WHERE id = p_user_id;

  IF p_new_role = 'senior_player' THEN
    INSERT INTO public.user_permissions (user_id)
    VALUES (p_user_id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  IF to_regprocedure('public.log_admin_activity(text,uuid,jsonb,text)') IS NOT NULL THEN
    PERFORM public.log_admin_activity(
      'role_changed',
      p_user_id,
      jsonb_build_object('old_role', v_current_role, 'new_role', p_new_role),
      format('Changed role for %s from %s to %s', v_full_name, v_current_role, p_new_role)
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'message', format('Successfully changed role for %s to %s', v_full_name, p_new_role)
  );
END;
$$;

-- Reconcile linking functions to always use linking_audit.action, look up
-- student names from public.students (not profiles), and log valid actions.
DO $$
BEGIN
  IF to_regclass('public.linking_audit') IS NOT NULL THEN
    ALTER TABLE public.linking_audit DROP CONSTRAINT IF EXISTS linking_audit_action_check;
    ALTER TABLE public.linking_audit ADD CONSTRAINT linking_audit_action_check CHECK (
      action IN (
        'code_generated',
        'code_redeemed',
        'code_revoked',
        'code_expired',
        'manual_link_created',
        'link_removed',
        'redemption_failed',
        'child_info_updated',
        'change_request_created',
        'change_request_approved',
        'change_request_rejected'
      )
    );
  END IF;
END;
$$;

DO $$
BEGIN
  IF to_regclass('public.linking_codes') IS NOT NULL AND to_regclass('public.linking_audit') IS NOT NULL THEN
    CREATE OR REPLACE FUNCTION public.generate_linking_code(p_student_id UUID)
    RETURNS TEXT
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = public
    AS $fn$
    DECLARE
      v_plain_code TEXT;
      v_code_hash TEXT;
      v_student_name TEXT;
      v_code_id UUID;
    BEGIN
      IF NOT public.is_staff() THEN
        RAISE EXCEPTION 'Only staff members can generate linking codes';
      END IF;

      SELECT name INTO v_student_name FROM public.students WHERE id = p_student_id;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Student not found';
      END IF;

      v_plain_code := UPPER(
        SUBSTRING(MD5(gen_random_uuid()::TEXT) FROM 1 FOR 4) || '-' ||
        SUBSTRING(MD5(gen_random_uuid()::TEXT) FROM 1 FOR 4)
      );
      v_code_hash := extensions.crypt(v_plain_code, extensions.gen_salt('bf', 10));

      INSERT INTO public.linking_codes (code_hash, student_id, created_by, expires_at)
      VALUES (v_code_hash, p_student_id, auth.uid(), NOW() + INTERVAL '24 hours')
      RETURNING id INTO v_code_id;

      INSERT INTO public.linking_audit (action, student_id, linking_code_id, performed_by, metadata)
      VALUES (
        'code_generated',
        p_student_id,
        v_code_id,
        auth.uid(),
        jsonb_build_object('code_id', v_code_id, 'expires_at', NOW() + INTERVAL '24 hours')
      );

      IF to_regprocedure('public.log_admin_activity(text,uuid,jsonb,text)') IS NOT NULL THEN
        PERFORM public.log_admin_activity(
          'linking_code_generated',
          NULL,
          jsonb_build_object('student_id', p_student_id, 'code_id', v_code_id),
          format('Generated linking code for %s', v_student_name)
        );
      END IF;

      RETURN v_plain_code;
    END;
    $fn$;

    CREATE OR REPLACE FUNCTION public.revoke_linking_code(p_code_id UUID)
    RETURNS BOOLEAN
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = public
    AS $fn$
    DECLARE
      v_student_id UUID;
      v_student_name TEXT;
    BEGIN
      IF NOT public.is_staff() THEN
        RAISE EXCEPTION 'Only staff members can revoke linking codes';
      END IF;

      SELECT lc.student_id, s.name
      INTO v_student_id, v_student_name
      FROM public.linking_codes lc
      JOIN public.students s ON lc.student_id = s.id
      WHERE lc.id = p_code_id;

      IF NOT FOUND THEN
        RETURN FALSE;
      END IF;

      UPDATE public.linking_codes
      SET is_revoked = TRUE, revoked_at = NOW(), revoked_by = auth.uid()
      WHERE id = p_code_id AND is_revoked = FALSE AND redeemed_at IS NULL;

      IF NOT FOUND THEN
        RETURN FALSE;
      END IF;

      INSERT INTO public.linking_audit (action, student_id, linking_code_id, performed_by)
      VALUES ('code_revoked', v_student_id, p_code_id, auth.uid());

      IF to_regprocedure('public.log_admin_activity(text,uuid,jsonb,text)') IS NOT NULL THEN
        PERFORM public.log_admin_activity(
          'linking_code_revoked',
          NULL,
          jsonb_build_object('student_id', v_student_id, 'code_id', p_code_id),
          format('Revoked linking code for %s', v_student_name)
        );
      END IF;

      RETURN TRUE;
    END;
    $fn$;

    CREATE OR REPLACE FUNCTION public.manual_link_parent_student(
      p_parent_id UUID,
      p_student_id UUID
    )
    RETURNS BOOLEAN
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = public
    AS $fn$
    DECLARE
      v_parent_name TEXT;
      v_student_name TEXT;
    BEGIN
      IF NOT public.is_staff() THEN
        RAISE EXCEPTION 'Only staff members can manually link parents and students';
      END IF;

      SELECT name INTO v_parent_name FROM public.profiles WHERE id = p_parent_id AND role = 'parent';
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Parent account not found';
      END IF;

      SELECT name INTO v_student_name FROM public.students WHERE id = p_student_id;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Student not found';
      END IF;

      IF EXISTS (
        SELECT 1 FROM public.parent_students
        WHERE parent_id = p_parent_id AND student_id = p_student_id
      ) THEN
        RETURN FALSE;
      END IF;

      INSERT INTO public.parent_students (parent_id, student_id)
      VALUES (p_parent_id, p_student_id);

      INSERT INTO public.linking_audit (action, parent_id, student_id, performed_by, metadata)
      VALUES (
        'manual_link_created',
        p_parent_id,
        p_student_id,
        auth.uid(),
        jsonb_build_object('method', 'admin_manual')
      );

      IF to_regprocedure('public.log_admin_activity(text,uuid,jsonb,text)') IS NOT NULL THEN
        PERFORM public.log_admin_activity(
          'parent_linked',
          p_parent_id,
          jsonb_build_object('student_id', p_student_id, 'method', 'manual'),
          format('Manually linked parent %s to student %s', v_parent_name, v_student_name)
        );
      END IF;

      RETURN TRUE;
    END;
    $fn$;

    CREATE OR REPLACE FUNCTION public.remove_parent_student_link(
      p_parent_id UUID,
      p_student_id UUID
    )
    RETURNS BOOLEAN
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = public
    AS $fn$
    DECLARE
      v_parent_name TEXT;
      v_student_name TEXT;
    BEGIN
      IF NOT public.is_staff() THEN
        RAISE EXCEPTION 'Only staff members can remove parent-student links';
      END IF;

      SELECT name INTO v_parent_name FROM public.profiles WHERE id = p_parent_id;
      SELECT name INTO v_student_name FROM public.students WHERE id = p_student_id;

      DELETE FROM public.parent_students
      WHERE parent_id = p_parent_id AND student_id = p_student_id;

      IF NOT FOUND THEN
        RETURN FALSE;
      END IF;

      INSERT INTO public.linking_audit (action, parent_id, student_id, performed_by)
      VALUES ('link_removed', p_parent_id, p_student_id, auth.uid());

      IF to_regprocedure('public.log_admin_activity(text,uuid,jsonb,text)') IS NOT NULL THEN
        PERFORM public.log_admin_activity(
          'parent_unlinked',
          p_parent_id,
          jsonb_build_object('student_id', p_student_id),
          format('Removed link between parent %s and student %s', v_parent_name, v_student_name)
        );
      END IF;

      RETURN TRUE;
    END;
    $fn$;
  END IF;
END;
$$;

-- ============================================================================
-- 6. PARENT CHANGE REQUESTS (reconciled & bug-fixed from migration 013)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.parent_change_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  field_name TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewer_notes TEXT,
  CONSTRAINT valid_field_name CHECK (
    field_name IN (
      'guardian_name',
      'guardian_phone',
      'guardian_whatsapp',
      'guardian_email',
      'guardian_address',
      'name',
      'full_name',
      'dob',
      'grade',
      'birth_cert_no',
      'nic'
    )
  )
);

-- Drop overly strict constraint from draft 013 so a parent can re-submit after
-- an earlier request was approved or rejected.
ALTER TABLE public.parent_change_requests
  DROP CONSTRAINT IF EXISTS unique_pending_request;

CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_pending_change_request
  ON public.parent_change_requests (parent_id, student_id, field_name)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_change_requests_parent_id ON public.parent_change_requests(parent_id);
CREATE INDEX IF NOT EXISTS idx_change_requests_student_id ON public.parent_change_requests(student_id);
CREATE INDEX IF NOT EXISTS idx_change_requests_status ON public.parent_change_requests(status);
CREATE INDEX IF NOT EXISTS idx_change_requests_submitted_at ON public.parent_change_requests(submitted_at DESC);

ALTER TABLE public.parent_change_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Parents can view their own change requests" ON public.parent_change_requests;
CREATE POLICY "Parents can view their own change requests"
  ON public.parent_change_requests FOR SELECT
  TO authenticated
  USING (parent_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Parents can create change requests for linked children" ON public.parent_change_requests;
CREATE POLICY "Parents can create change requests for linked children"
  ON public.parent_change_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    parent_id = (SELECT auth.uid())
    AND status = 'pending'
    AND EXISTS (
      SELECT 1 FROM public.parent_students ps
      WHERE ps.parent_id = (SELECT auth.uid())
        AND ps.student_id = parent_change_requests.student_id
    )
  );

DROP POLICY IF EXISTS "Parents can cancel their own pending requests" ON public.parent_change_requests;
CREATE POLICY "Parents can cancel their own pending requests"
  ON public.parent_change_requests FOR DELETE
  TO authenticated
  USING (
    parent_id = (SELECT auth.uid())
    AND status = 'pending'
  );

DROP POLICY IF EXISTS "Staff can view all change requests" ON public.parent_change_requests;
CREATE POLICY "Staff can view all change requests"
  ON public.parent_change_requests FOR SELECT
  TO authenticated
  USING (public.is_staff());

DROP POLICY IF EXISTS "Staff can update change requests" ON public.parent_change_requests;
CREATE POLICY "Staff can update change requests"
  ON public.parent_change_requests FOR UPDATE
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

CREATE OR REPLACE FUNCTION public.submit_child_info_change(
  p_student_id UUID,
  p_field_name TEXT,
  p_new_value TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_parent_id UUID := auth.uid();
  v_clean_value TEXT := trim(COALESCE(p_new_value, ''));
  v_current_value TEXT;
  v_requires_approval BOOLEAN;
  v_request_id UUID;
BEGIN
  IF v_parent_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.parent_students
    WHERE parent_id = v_parent_id AND student_id = p_student_id
  ) THEN
    RAISE EXCEPTION 'You are not linked to this student';
  END IF;

  IF p_field_name NOT IN (
    'guardian_name', 'guardian_phone', 'guardian_whatsapp',
    'guardian_email', 'guardian_address', 'name', 'full_name',
    'dob', 'grade', 'birth_cert_no', 'nic'
  ) THEN
    RAISE EXCEPTION 'Invalid field name';
  END IF;

  IF v_clean_value = '' AND p_field_name IN ('name', 'dob') THEN
    RAISE EXCEPTION 'This field cannot be empty';
  END IF;

  IF p_field_name = 'dob' THEN
    PERFORM v_clean_value::date;
  END IF;

  EXECUTE format('SELECT %I::TEXT FROM public.students WHERE id = $1', p_field_name)
    INTO v_current_value
    USING p_student_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Student not found';
  END IF;

  IF v_current_value IS NOT DISTINCT FROM NULLIF(v_clean_value, '') THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Value is already set to this',
      'no_change', true
    );
  END IF;

  v_requires_approval := p_field_name IN ('name', 'full_name', 'dob', 'birth_cert_no', 'nic');

  IF NOT v_requires_approval THEN
    EXECUTE format('UPDATE public.students SET %I = $1, updated_at = NOW() WHERE id = $2', p_field_name)
      USING NULLIF(v_clean_value, ''), p_student_id;

    IF to_regclass('public.linking_audit') IS NOT NULL THEN
      INSERT INTO public.linking_audit (action, parent_id, student_id, performed_by, metadata)
      VALUES (
        'child_info_updated',
        v_parent_id,
        p_student_id,
        v_parent_id,
        jsonb_build_object(
          'field', p_field_name,
          'old_value', v_current_value,
          'new_value', NULLIF(v_clean_value, ''),
          'direct_update', true
        )
      );
    END IF;

    RETURN jsonb_build_object(
      'success', true,
      'applied_immediately', true,
      'message', 'Information updated successfully'
    );
  END IF;

  INSERT INTO public.parent_change_requests (
    parent_id, student_id, field_name, old_value, new_value
  ) VALUES (
    v_parent_id, p_student_id, p_field_name, v_current_value, v_clean_value
  )
  RETURNING id INTO v_request_id;

  IF to_regclass('public.linking_audit') IS NOT NULL THEN
    INSERT INTO public.linking_audit (action, parent_id, student_id, performed_by, metadata)
    VALUES (
      'change_request_created',
      v_parent_id,
      p_student_id,
      v_parent_id,
      jsonb_build_object(
        'request_id', v_request_id,
        'field', p_field_name,
        'old_value', v_current_value,
        'new_value', v_clean_value
      )
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'requires_approval', true,
    'request_id', v_request_id,
    'message', 'Change request submitted for admin approval'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_change_request(
  p_request_id UUID,
  p_reviewer_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request RECORD;
  v_reviewer_id UUID := auth.uid();
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Only staff and admins can approve change requests';
  END IF;

  SELECT * INTO v_request
  FROM public.parent_change_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF v_request IS NULL THEN
    RAISE EXCEPTION 'Change request not found';
  END IF;

  IF v_request.status <> 'pending' THEN
    RAISE EXCEPTION 'Request has already been reviewed';
  END IF;

  IF v_request.field_name = 'dob' THEN
    UPDATE public.students
    SET dob = v_request.new_value::date, updated_at = NOW()
    WHERE id = v_request.student_id;
  ELSE
    EXECUTE format('UPDATE public.students SET %I = $1, updated_at = NOW() WHERE id = $2', v_request.field_name)
      USING NULLIF(v_request.new_value, ''), v_request.student_id;
  END IF;

  UPDATE public.parent_change_requests
  SET status = 'approved',
      reviewed_at = NOW(),
      reviewed_by = v_reviewer_id,
      reviewer_notes = NULLIF(trim(COALESCE(p_reviewer_notes, '')), '')
  WHERE id = p_request_id;

  IF to_regclass('public.linking_audit') IS NOT NULL THEN
    INSERT INTO public.linking_audit (action, parent_id, student_id, performed_by, metadata)
    VALUES (
      'change_request_approved',
      v_request.parent_id,
      v_request.student_id,
      v_reviewer_id,
      jsonb_build_object(
        'request_id', p_request_id,
        'field', v_request.field_name,
        'old_value', v_request.old_value,
        'new_value', v_request.new_value,
        'reviewer_notes', p_reviewer_notes
      )
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Change request approved and applied'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_change_request(
  p_request_id UUID,
  p_reviewer_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request RECORD;
  v_reviewer_id UUID := auth.uid();
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Only staff and admins can reject change requests';
  END IF;

  SELECT * INTO v_request
  FROM public.parent_change_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF v_request IS NULL THEN
    RAISE EXCEPTION 'Change request not found';
  END IF;

  IF v_request.status <> 'pending' THEN
    RAISE EXCEPTION 'Request has already been reviewed';
  END IF;

  UPDATE public.parent_change_requests
  SET status = 'rejected',
      reviewed_at = NOW(),
      reviewed_by = v_reviewer_id,
      reviewer_notes = NULLIF(trim(COALESCE(p_reviewer_notes, '')), '')
  WHERE id = p_request_id;

  IF to_regclass('public.linking_audit') IS NOT NULL THEN
    INSERT INTO public.linking_audit (action, parent_id, student_id, performed_by, metadata)
    VALUES (
      'change_request_rejected',
      v_request.parent_id,
      v_request.student_id,
      v_reviewer_id,
      jsonb_build_object(
        'request_id', p_request_id,
        'field', v_request.field_name,
        'reviewer_notes', p_reviewer_notes
      )
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Change request rejected'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_change_requests()
RETURNS TABLE (
  id UUID,
  student_id UUID,
  student_name TEXT,
  field_name TEXT,
  old_value TEXT,
  new_value TEXT,
  status TEXT,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  reviewer_notes TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    pcr.id,
    pcr.student_id,
    s.name AS student_name,
    pcr.field_name,
    pcr.old_value,
    pcr.new_value,
    pcr.status,
    pcr.submitted_at,
    pcr.reviewed_at,
    pcr.reviewer_notes
  FROM public.parent_change_requests pcr
  JOIN public.students s ON s.id = pcr.student_id
  WHERE pcr.parent_id = auth.uid()
  ORDER BY pcr.submitted_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.get_all_change_requests(
  p_status TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  parent_id UUID,
  parent_name TEXT,
  student_id UUID,
  student_name TEXT,
  field_name TEXT,
  old_value TEXT,
  new_value TEXT,
  status TEXT,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  reviewed_by_name TEXT,
  reviewer_notes TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Only staff and admins can view all change requests';
  END IF;

  RETURN QUERY
  SELECT
    pcr.id,
    pcr.parent_id,
    parent_p.name AS parent_name,
    pcr.student_id,
    s.name AS student_name,
    pcr.field_name,
    pcr.old_value,
    pcr.new_value,
    pcr.status,
    pcr.submitted_at,
    pcr.reviewed_at,
    reviewer_p.name AS reviewed_by_name,
    pcr.reviewer_notes
  FROM public.parent_change_requests pcr
  JOIN public.students s ON s.id = pcr.student_id
  LEFT JOIN public.profiles parent_p ON parent_p.id = pcr.parent_id
  LEFT JOIN public.profiles reviewer_p ON reviewer_p.id = pcr.reviewed_by
  WHERE p_status IS NULL OR pcr.status = p_status
  ORDER BY
    CASE WHEN pcr.status = 'pending' THEN 0 ELSE 1 END,
    pcr.submitted_at DESC;
END;
$$;

-- ============================================================================
-- 7. TIGHTEN FUNCTION EXECUTE GRANTS (never leave SECURITY DEFINER on PUBLIC)
-- ============================================================================

DO $$
DECLARE
  fn RECORD;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'current_user_role',
        'current_user_disabled_at',
        'is_staff',
        'is_admin',
        'is_super_admin',
        'is_last_super_admin',
        'is_parent_of',
        'has_permission',
        'can_mark_attendance',
        'can_manage_students',
        'can_add_achievements',
        'can_register_tournaments',
        'can_promote_belts',
        'bulk_mark_attendance',
        'admin_create_staff_user',
        'admin_delete_user',
        'change_user_role',
        'generate_linking_code',
        'revoke_linking_code',
        'manual_link_parent_student',
        'remove_parent_student_link',
        'submit_child_info_change',
        'approve_change_request',
        'reject_change_request',
        'get_my_change_requests',
        'get_all_change_requests'
      )
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', fn.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', fn.sig);
  END LOOP;
END;
$$;

COMMIT;

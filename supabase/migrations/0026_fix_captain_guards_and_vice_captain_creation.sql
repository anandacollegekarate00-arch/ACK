-- Migration 0026: Fix captain security guards and allow creating vice_captain accounts
-- Safe & idempotent to run in Supabase SQL Editor after migration 0025.
--
-- Fixes found during final QA & security audit:
-- 1. is_last_super_admin() still checked role = 'super_admin' after migration 0025
--    renamed admin/super_admin accounts to 'captain'.
-- 2. admin_delete_user() allowed coach/vice_captain to delete a captain, and did
--    not stop deletion of the last active captain.
-- 3. admin_create_staff_user() rejected 'vice_captain' even though the app UI
--    supports it, and did not restrict creating 'captain' accounts to captains.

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
      WHERE id = p_user_id AND role = 'captain' AND disabled_at IS NULL
    )
    AND (
      SELECT COUNT(*) FROM public.profiles
      WHERE role = 'captain' AND disabled_at IS NULL
    ) = 1;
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

  IF v_target_role = 'captain' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only a Captain can delete another Captain account';
  END IF;

  IF public.is_last_super_admin(target_user_id) THEN
    RAISE EXCEPTION 'Cannot delete the last active Captain';
  END IF;

  DELETE FROM public.user_permissions WHERE user_id = target_user_id;
  DELETE FROM public.profiles WHERE id = target_user_id;
  DELETE FROM auth.users WHERE id = target_user_id;

  RETURN TRUE;
END;
$$;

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

  IF user_role NOT IN ('captain', 'coach', 'vice_captain', 'senior_player') THEN
    RAISE EXCEPTION 'Invalid role. Must be captain, coach, vice_captain, or senior_player';
  END IF;

  -- Prevent privilege escalation: only a Captain can create another Captain account.
  IF user_role = 'captain' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only a Captain can create another Captain account';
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
      can_promote_belts,
      updated_at
    ) VALUES (
      new_user_id,
      COALESCE((user_permissions->>'can_mark_attendance')::boolean, false),
      COALESCE((user_permissions->>'can_manage_students')::boolean, false),
      COALESCE((user_permissions->>'can_add_achievements')::boolean, false),
      COALESCE((user_permissions->>'can_register_tournaments')::boolean, false),
      COALESCE((user_permissions->>'can_promote_belts')::boolean, false),
      NOW()
    )
    ON CONFLICT (user_id) DO UPDATE
    SET
      can_mark_attendance = EXCLUDED.can_mark_attendance,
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

REVOKE ALL ON FUNCTION public.is_last_super_admin(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_last_super_admin(UUID) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_delete_user(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_delete_user(UUID) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_create_staff_user(TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_create_staff_user(TEXT, TEXT, TEXT, JSONB) TO authenticated;

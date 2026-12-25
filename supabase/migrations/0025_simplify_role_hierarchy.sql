-- Migration 0025: Simplify role hierarchy
-- Power order: captain > coach = vice_captain > senior_player > parent
-- Replaces admin / super_admin with captain. Safe & idempotent.

-- 1. Update CHECK constraint on profiles.role to include vice_captain
--    (temporarily keeps legacy admin/super_admin while migrating rows).
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('captain', 'vice_captain', 'coach', 'senior_player', 'parent', 'admin', 'super_admin'));

-- 2. Migrate any existing admin / super_admin accounts to captain
UPDATE public.profiles
SET role = 'captain'
WHERE role IN ('admin', 'super_admin');

-- 3. Tighten CHECK constraint to the clean 5-role hierarchy
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('captain', 'vice_captain', 'coach', 'senior_player', 'parent'));

-- 4. Update unified role helper functions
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
      AND p.role IN ('captain', 'coach', 'vice_captain')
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
      AND p.role = 'captain'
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
  SELECT public.is_admin();
$$;

-- 5. Allow captain to assign any role in the simplified hierarchy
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
  v_actor_role TEXT;
  v_target_role TEXT;
  v_target_name TEXT;
BEGIN
  SELECT role INTO v_actor_role
  FROM public.profiles
  WHERE id = auth.uid() AND disabled_at IS NULL;

  IF v_actor_role IS DISTINCT FROM 'captain' THEN
    RAISE EXCEPTION 'Only a Captain can change user roles';
  END IF;

  IF p_new_role NOT IN ('captain', 'coach', 'vice_captain', 'senior_player', 'parent') THEN
    RAISE EXCEPTION 'Invalid role: %', p_new_role;
  END IF;

  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'You cannot change your own role';
  END IF;

  SELECT role, name INTO v_target_role, v_target_name
  FROM public.profiles
  WHERE id = p_user_id;

  IF v_target_role IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  UPDATE public.profiles
  SET role = p_new_role
  WHERE id = p_user_id;

  IF p_new_role = 'senior_player' THEN
    INSERT INTO public.user_permissions (user_id)
    VALUES (p_user_id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'message', format('Updated %s from %s to %s', COALESCE(v_target_name, 'user'), v_target_role, p_new_role)
  );
END;
$$;

-- 6. Allow captain in revoke_admin (reverts another captain to parent/specified role)
CREATE OR REPLACE FUNCTION public.revoke_admin(
  p_user_id UUID,
  p_new_role TEXT DEFAULT 'parent'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public.change_user_role(p_user_id, p_new_role);
END;
$$;

-- 7. Allow captain in promote_to_admin (promotes user to captain)
CREATE OR REPLACE FUNCTION public.promote_to_admin(
  p_user_id UUID,
  p_role TEXT DEFAULT 'captain'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public.change_user_role(p_user_id, 'captain');
END;
$$;

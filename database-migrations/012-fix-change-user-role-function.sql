-- =====================================================
-- Migration 012: Fix change_user_role function
-- =====================================================
-- Description: Updates change_user_role to allow changing student roles
--              and fixes the validation logic
-- =====================================================

BEGIN;

-- Drop and recreate the function with better logic
CREATE OR REPLACE FUNCTION change_user_role(
    p_user_id UUID,
    p_new_role TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_current_role TEXT;
    v_full_name TEXT;
BEGIN
    -- Check if caller is admin
    IF NOT is_admin() THEN
        RAISE EXCEPTION 'Only admins can change user roles';
    END IF;
    
    -- Validate new role (allow student role now)
    IF p_new_role NOT IN ('coach', 'captain', 'senior_player', 'parent', 'student', 'committee') THEN
        RAISE EXCEPTION 'Invalid role. Use promote_to_admin for admin roles';
    END IF;
    
    -- Get current role and name
    SELECT role, COALESCE(name, email) as full_name
    INTO v_current_role, v_full_name
    FROM profiles p
    LEFT JOIN auth.users u ON p.id = u.id
    WHERE p.id = p_user_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User not found';
    END IF;
    
    -- Prevent changing admin roles via this function
    IF v_current_role IN ('admin', 'super_admin') THEN
        RAISE EXCEPTION 'Use revoke_admin to change admin roles';
    END IF;
    
    -- Check if already has this role
    IF v_current_role = p_new_role THEN
        RAISE EXCEPTION 'User already has this role';
    END IF;
    
    -- Update role
    UPDATE profiles
    SET role = p_new_role
    WHERE id = p_user_id;
    
    -- Log activity
    PERFORM log_admin_activity(
        'role_changed',
        p_user_id,
        jsonb_build_object(
            'old_role', v_current_role,
            'new_role', p_new_role
        ),
        format('Changed role for %s from %s to %s', v_full_name, v_current_role, p_new_role)
    );
    
    RETURN jsonb_build_object(
        'success', true,
        'message', format('Successfully changed role for %s to %s', v_full_name, p_new_role)
    );
END;
$$;

COMMIT;

-- =====================================================
-- Migration 003: Admin Panel System
-- =====================================================
-- Description: Adds admin roles, account suspension, activity logging,
--              and helper functions for the admin panel
-- Dependencies: Requires migration 002 (parent-linking-codes.sql)
-- =====================================================

BEGIN;

-- =====================================================
-- PART 1: EXTEND PROFILES TABLE
-- =====================================================

-- Add new roles to the CHECK constraint
ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE profiles
ADD CONSTRAINT profiles_role_check 
CHECK (role IN ('coach', 'captain', 'senior_player', 'parent', 'admin', 'super_admin'));

-- Add disabled_at column for account suspension
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS disabled_at TIMESTAMPTZ DEFAULT NULL;

-- Add index for filtering disabled accounts
CREATE INDEX IF NOT EXISTS idx_profiles_disabled_at ON profiles(disabled_at) WHERE disabled_at IS NOT NULL;

-- Add index for filtering by role
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- =====================================================
-- PART 2: ADMIN ACTIVITY LOG TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS admin_activity_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Who performed the action
    performed_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
    
    -- What action was performed
    action_type TEXT NOT NULL CHECK (action_type IN (
        'user_created',
        'user_updated',
        'user_disabled',
        'user_enabled',
        'user_deleted',
        'role_changed',
        'admin_promoted',
        'admin_demoted',
        'parent_linked',
        'parent_unlinked',
        'linking_code_generated',
        'linking_code_revoked',
        'password_reset',
        'permissions_modified'
    )),
    
    -- Target user (optional - for user-specific actions)
    target_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    
    -- When it happened
    performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Additional context (JSONB for flexibility)
    metadata JSONB DEFAULT '{}'::jsonb,
    
    -- Human-readable description
    description TEXT,
    
    -- IP address (optional, for security auditing)
    ip_address INET
);

-- Indexes for efficient querying
CREATE INDEX idx_admin_activity_log_performed_by ON admin_activity_log(performed_by);
CREATE INDEX idx_admin_activity_log_target_user ON admin_activity_log(target_user_id);
CREATE INDEX idx_admin_activity_log_action_type ON admin_activity_log(action_type);
CREATE INDEX idx_admin_activity_log_performed_at ON admin_activity_log(performed_at DESC);

-- Enable RLS
ALTER TABLE admin_activity_log ENABLE ROW LEVEL SECURITY;

-- Policy: Admins can view all activity logs
CREATE POLICY admin_activity_log_view_policy ON admin_activity_log
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE profiles.user_id = auth.uid()
            AND profiles.role IN ('admin', 'super_admin')
        )
    );

-- Policy: Only the system can insert activity logs (via functions)
CREATE POLICY admin_activity_log_insert_policy ON admin_activity_log
    FOR INSERT
    WITH CHECK (performed_by = auth.uid());

-- =====================================================
-- PART 3: HELPER FUNCTIONS
-- =====================================================

-- Check if current user is admin or super_admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles
        WHERE user_id = auth.uid()
        AND role IN ('admin', 'super_admin')
        AND disabled_at IS NULL
    );
END;
$$;

-- Check if current user is super_admin specifically
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles
        WHERE user_id = auth.uid()
        AND role = 'super_admin'
        AND disabled_at IS NULL
    );
END;
$$;

-- Check if a specific user is the last super_admin
CREATE OR REPLACE FUNCTION is_last_super_admin(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
    v_super_admin_count INTEGER;
    v_is_super_admin BOOLEAN;
BEGIN
    -- Check if the user is a super_admin
    SELECT role = 'super_admin' AND disabled_at IS NULL
    INTO v_is_super_admin
    FROM profiles
    WHERE user_id = p_user_id;
    
    -- If not a super_admin, return false
    IF NOT v_is_super_admin THEN
        RETURN FALSE;
    END IF;
    
    -- Count active super_admins
    SELECT COUNT(*)
    INTO v_super_admin_count
    FROM profiles
    WHERE role = 'super_admin'
    AND disabled_at IS NULL;
    
    -- If only 1 super_admin exists, they are the last one
    RETURN v_super_admin_count = 1;
END;
$$;

-- Update the existing is_staff function to include admins
CREATE OR REPLACE FUNCTION is_staff()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles
        WHERE user_id = auth.uid()
        AND role IN ('coach', 'captain', 'admin', 'super_admin')
        AND disabled_at IS NULL
    );
END;
$$;

-- =====================================================
-- PART 4: ACTIVITY LOGGING HELPER
-- =====================================================

-- Log admin activity
CREATE OR REPLACE FUNCTION log_admin_activity(
    p_action_type TEXT,
    p_target_user_id UUID DEFAULT NULL,
    p_metadata JSONB DEFAULT '{}'::jsonb,
    p_description TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_log_id UUID;
BEGIN
    -- Insert activity log
    INSERT INTO admin_activity_log (
        performed_by,
        action_type,
        target_user_id,
        metadata,
        description
    ) VALUES (
        auth.uid(),
        p_action_type,
        p_target_user_id,
        p_metadata,
        p_description
    )
    RETURNING id INTO v_log_id;
    
    RETURN v_log_id;
END;
$$;

-- =====================================================
-- PART 5: ADMIN OPERATION FUNCTIONS
-- =====================================================

-- Promote user to admin
CREATE OR REPLACE FUNCTION promote_to_admin(
    p_user_id UUID,
    p_role TEXT DEFAULT 'admin' -- 'admin' or 'super_admin'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_current_role TEXT;
    v_full_name TEXT;
BEGIN
    -- Check if caller is super_admin
    IF NOT is_super_admin() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Only super admins can promote users'
        );
    END IF;
    
    -- Validate role
    IF p_role NOT IN ('admin', 'super_admin') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Invalid role. Must be admin or super_admin'
        );
    END IF;
    
    -- Get current role and name
    SELECT role, full_name
    INTO v_current_role, v_full_name
    FROM profiles
    WHERE user_id = p_user_id;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'User not found'
        );
    END IF;
    
    -- Check if already has this role
    IF v_current_role = p_role THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'User already has this role'
        );
    END IF;
    
    -- Update role
    UPDATE profiles
    SET role = p_role
    WHERE user_id = p_user_id;
    
    -- Log activity
    PERFORM log_admin_activity(
        'admin_promoted',
        p_user_id,
        jsonb_build_object(
            'old_role', v_current_role,
            'new_role', p_role
        ),
        format('Promoted %s from %s to %s', v_full_name, v_current_role, p_role)
    );
    
    RETURN jsonb_build_object(
        'success', true,
        'message', format('Successfully promoted %s to %s', v_full_name, p_role)
    );
END;
$$;

-- Revoke admin privileges
CREATE OR REPLACE FUNCTION revoke_admin(
    p_user_id UUID,
    p_new_role TEXT DEFAULT 'parent' -- Role to demote to
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_current_role TEXT;
    v_full_name TEXT;
BEGIN
    -- Check if caller is super_admin
    IF NOT is_super_admin() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Only super admins can revoke admin privileges'
        );
    END IF;
    
    -- Prevent self-demotion
    IF p_user_id = auth.uid() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'You cannot demote yourself'
        );
    END IF;
    
    -- Check if target is last super_admin
    IF is_last_super_admin(p_user_id) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Cannot demote the last super admin'
        );
    END IF;
    
    -- Validate new role
    IF p_new_role NOT IN ('coach', 'captain', 'senior_player', 'parent') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Invalid role'
        );
    END IF;
    
    -- Get current role and name
    SELECT role, full_name
    INTO v_current_role, v_full_name
    FROM profiles
    WHERE user_id = p_user_id;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'User not found'
        );
    END IF;
    
    -- Check if user is actually an admin
    IF v_current_role NOT IN ('admin', 'super_admin') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'User is not an admin'
        );
    END IF;
    
    -- Update role
    UPDATE profiles
    SET role = p_new_role
    WHERE user_id = p_user_id;
    
    -- Log activity
    PERFORM log_admin_activity(
        'admin_demoted',
        p_user_id,
        jsonb_build_object(
            'old_role', v_current_role,
            'new_role', p_new_role
        ),
        format('Demoted %s from %s to %s', v_full_name, v_current_role, p_new_role)
    );
    
    RETURN jsonb_build_object(
        'success', true,
        'message', format('Successfully demoted %s to %s', v_full_name, p_new_role)
    );
END;
$$;

-- Toggle account status (disable/enable)
CREATE OR REPLACE FUNCTION toggle_account_status(
    p_user_id UUID,
    p_disable BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_full_name TEXT;
    v_role TEXT;
BEGIN
    -- Check if caller is admin
    IF NOT is_admin() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Only admins can toggle account status'
        );
    END IF;
    
    -- Prevent self-suspension
    IF p_user_id = auth.uid() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'You cannot disable your own account'
        );
    END IF;
    
    -- Check if target is last super_admin
    IF p_disable AND is_last_super_admin(p_user_id) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Cannot disable the last super admin'
        );
    END IF;
    
    -- Get user info
    SELECT full_name, role
    INTO v_full_name, v_role
    FROM profiles
    WHERE user_id = p_user_id;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'User not found'
        );
    END IF;
    
    -- Update disabled_at
    UPDATE profiles
    SET disabled_at = CASE 
        WHEN p_disable THEN NOW()
        ELSE NULL
    END
    WHERE user_id = p_user_id;
    
    -- Log activity
    PERFORM log_admin_activity(
        CASE WHEN p_disable THEN 'user_disabled' ELSE 'user_enabled' END,
        p_user_id,
        jsonb_build_object('role', v_role),
        format('%s account for %s (%s)', 
            CASE WHEN p_disable THEN 'Disabled' ELSE 'Enabled' END,
            v_full_name,
            v_role
        )
    );
    
    RETURN jsonb_build_object(
        'success', true,
        'message', format('Successfully %s account for %s',
            CASE WHEN p_disable THEN 'disabled' ELSE 'enabled' END,
            v_full_name
        )
    );
END;
$$;

-- Change user role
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
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Only admins can change user roles'
        );
    END IF;
    
    -- Validate new role
    IF p_new_role NOT IN ('coach', 'captain', 'senior_player', 'parent') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Invalid role. Use promote_to_admin for admin roles'
        );
    END IF;
    
    -- Get current role and name
    SELECT role, full_name
    INTO v_current_role, v_full_name
    FROM profiles
    WHERE user_id = p_user_id;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'User not found'
        );
    END IF;
    
    -- Prevent changing admin roles via this function
    IF v_current_role IN ('admin', 'super_admin') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Use revoke_admin to change admin roles'
        );
    END IF;
    
    -- Check if already has this role
    IF v_current_role = p_new_role THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'User already has this role'
        );
    END IF;
    
    -- Update role
    UPDATE profiles
    SET role = p_new_role
    WHERE user_id = p_user_id;
    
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

-- Get all users with filtering and pagination
CREATE OR REPLACE FUNCTION get_all_users(
    p_role_filter TEXT DEFAULT NULL,
    p_disabled_filter BOOLEAN DEFAULT NULL,
    p_search TEXT DEFAULT NULL,
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
    user_id UUID,
    email TEXT,
    full_name TEXT,
    role TEXT,
    disabled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ,
    last_sign_in_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
    -- Check if caller is admin
    IF NOT is_admin() THEN
        RAISE EXCEPTION 'Only admins can view all users';
    END IF;
    
    RETURN QUERY
    SELECT 
        p.user_id,
        u.email,
        p.full_name,
        p.role,
        p.disabled_at,
        u.created_at,
        u.last_sign_in_at
    FROM profiles p
    JOIN auth.users u ON p.user_id = u.id
    WHERE 
        (p_role_filter IS NULL OR p.role = p_role_filter)
        AND (p_disabled_filter IS NULL OR 
             (p_disabled_filter = true AND p.disabled_at IS NOT NULL) OR
             (p_disabled_filter = false AND p.disabled_at IS NULL))
        AND (p_search IS NULL OR 
             p.full_name ILIKE '%' || p_search || '%' OR
             u.email ILIKE '%' || p_search || '%')
    ORDER BY p.full_name ASC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$;

-- Get activity history with pagination
CREATE OR REPLACE FUNCTION get_activity_history(
    p_action_filter TEXT DEFAULT NULL,
    p_user_filter UUID DEFAULT NULL,
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
    id UUID,
    performed_by_id UUID,
    performed_by_name TEXT,
    action_type TEXT,
    target_user_id UUID,
    target_user_name TEXT,
    performed_at TIMESTAMPTZ,
    description TEXT,
    metadata JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
    -- Check if caller is admin
    IF NOT is_admin() THEN
        RAISE EXCEPTION 'Only admins can view activity history';
    END IF;
    
    RETURN QUERY
    SELECT 
        log.id,
        log.performed_by,
        performer.full_name as performed_by_name,
        log.action_type,
        log.target_user_id,
        target.full_name as target_user_name,
        log.performed_at,
        log.description,
        log.metadata
    FROM admin_activity_log log
    LEFT JOIN profiles performer ON log.performed_by = performer.user_id
    LEFT JOIN profiles target ON log.target_user_id = target.user_id
    WHERE 
        (p_action_filter IS NULL OR log.action_type = p_action_filter)
        AND (p_user_filter IS NULL OR log.performed_by = p_user_filter OR log.target_user_id = p_user_filter)
    ORDER BY log.performed_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$;

-- =====================================================
-- PART 6: UPDATE EXISTING FUNCTIONS TO LOG ACTIVITY
-- =====================================================

-- Update generate_linking_code to log activity
CREATE OR REPLACE FUNCTION generate_linking_code(p_student_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_plain_code TEXT;
    v_code_hash TEXT;
    v_student_name TEXT;
BEGIN
    -- Check if caller is staff
    IF NOT is_staff() THEN
        RAISE EXCEPTION 'Only staff members can generate linking codes';
    END IF;
    
    -- Generate random 8-character code (format: XXXX-XXXX)
    v_plain_code := UPPER(
        SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 4) || '-' ||
        SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 4)
    );
    
    -- Hash the code with bcrypt
    v_code_hash := crypt(v_plain_code, gen_salt('bf', 10));
    
    -- Get student name for logging
    SELECT full_name INTO v_student_name
    FROM profiles
    WHERE user_id = p_student_id;
    
    -- Insert the hashed code
    INSERT INTO linking_codes (
        code_hash,
        student_id,
        created_by,
        expires_at
    ) VALUES (
        v_code_hash,
        p_student_id,
        auth.uid(),
        NOW() + INTERVAL '24 hours'
    );
    
    -- Log to linking_audit (existing)
    INSERT INTO linking_audit (
        action_type,
        student_id,
        performed_by,
        metadata
    ) VALUES (
        'code_generated',
        p_student_id,
        auth.uid(),
        jsonb_build_object('expires_at', NOW() + INTERVAL '24 hours')
    );
    
    -- Log to admin_activity_log (new)
    PERFORM log_admin_activity(
        'linking_code_generated',
        p_student_id,
        jsonb_build_object('expires_at', NOW() + INTERVAL '24 hours'),
        format('Generated linking code for %s', v_student_name)
    );
    
    -- Return the PLAIN code (only time it's visible)
    RETURN v_plain_code;
END;
$$;

-- Update revoke_linking_code to log activity
CREATE OR REPLACE FUNCTION revoke_linking_code(p_code_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_student_id UUID;
    v_student_name TEXT;
BEGIN
    -- Check if caller is staff
    IF NOT is_staff() THEN
        RAISE EXCEPTION 'Only staff members can revoke linking codes';
    END IF;
    
    -- Get student info
    SELECT lc.student_id, p.full_name
    INTO v_student_id, v_student_name
    FROM linking_codes lc
    JOIN profiles p ON lc.student_id = p.user_id
    WHERE lc.id = p_code_id;
    
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    -- Mark code as revoked
    UPDATE linking_codes
    SET 
        is_revoked = TRUE,
        revoked_at = NOW(),
        revoked_by = auth.uid()
    WHERE id = p_code_id
    AND is_revoked = FALSE
    AND redeemed_at IS NULL;
    
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    -- Log to linking_audit (existing)
    INSERT INTO linking_audit (
        action_type,
        student_id,
        linking_code_id,
        performed_by
    ) VALUES (
        'code_revoked',
        v_student_id,
        p_code_id,
        auth.uid()
    );
    
    -- Log to admin_activity_log (new)
    PERFORM log_admin_activity(
        'linking_code_revoked',
        v_student_id,
        jsonb_build_object('code_id', p_code_id),
        format('Revoked linking code for %s', v_student_name)
    );
    
    RETURN TRUE;
END;
$$;

-- Update manual_link_parent_student to log activity
CREATE OR REPLACE FUNCTION manual_link_parent_student(
    p_parent_id UUID,
    p_student_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_parent_name TEXT;
    v_student_name TEXT;
BEGIN
    -- Check if caller is staff
    IF NOT is_staff() THEN
        RAISE EXCEPTION 'Only staff members can manually link parents and students';
    END IF;
    
    -- Get names for logging
    SELECT full_name INTO v_parent_name FROM profiles WHERE user_id = p_parent_id;
    SELECT full_name INTO v_student_name FROM profiles WHERE user_id = p_student_id;
    
    -- Check if link already exists
    IF EXISTS (
        SELECT 1 FROM parent_students
        WHERE parent_id = p_parent_id AND student_id = p_student_id
    ) THEN
        RETURN FALSE;
    END IF;
    
    -- Create the link
    INSERT INTO parent_students (parent_id, student_id)
    VALUES (p_parent_id, p_student_id);
    
    -- Log to linking_audit (existing)
    INSERT INTO linking_audit (
        action_type,
        parent_id,
        student_id,
        performed_by,
        metadata
    ) VALUES (
        'manual_link',
        p_parent_id,
        p_student_id,
        auth.uid(),
        jsonb_build_object('method', 'admin_manual')
    );
    
    -- Log to admin_activity_log (new)
    PERFORM log_admin_activity(
        'parent_linked',
        p_parent_id,
        jsonb_build_object(
            'student_id', p_student_id,
            'method', 'manual'
        ),
        format('Manually linked parent %s to student %s', v_parent_name, v_student_name)
    );
    
    RETURN TRUE;
END;
$$;

-- Update remove_parent_student_link to log activity
CREATE OR REPLACE FUNCTION remove_parent_student_link(
    p_parent_id UUID,
    p_student_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_parent_name TEXT;
    v_student_name TEXT;
BEGIN
    -- Check if caller is staff
    IF NOT is_staff() THEN
        RAISE EXCEPTION 'Only staff members can remove parent-student links';
    END IF;
    
    -- Get names for logging
    SELECT full_name INTO v_parent_name FROM profiles WHERE user_id = p_parent_id;
    SELECT full_name INTO v_student_name FROM profiles WHERE user_id = p_student_id;
    
    -- Remove the link
    DELETE FROM parent_students
    WHERE parent_id = p_parent_id AND student_id = p_student_id;
    
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    -- Log to linking_audit (existing)
    INSERT INTO linking_audit (
        action_type,
        parent_id,
        student_id,
        performed_by
    ) VALUES (
        'link_removed',
        p_parent_id,
        p_student_id,
        auth.uid()
    );
    
    -- Log to admin_activity_log (new)
    PERFORM log_admin_activity(
        'parent_unlinked',
        p_parent_id,
        jsonb_build_object('student_id', p_student_id),
        format('Removed link between parent %s and student %s', v_parent_name, v_student_name)
    );
    
    RETURN TRUE;
END;
$$;

-- =====================================================
-- PART 7: GRANT PERMISSIONS
-- =====================================================

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION is_last_super_admin(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION log_admin_activity(TEXT, UUID, JSONB, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION promote_to_admin(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION revoke_admin(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION toggle_account_status(UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION change_user_role(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_users(TEXT, BOOLEAN, TEXT, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_activity_history(TEXT, UUID, INTEGER, INTEGER) TO authenticated;

COMMIT;

-- =====================================================
-- VERIFICATION QUERIES (Run separately after migration)
-- =====================================================

-- Verify new roles are allowed
-- SELECT enum_range(NULL::user_role);

-- Verify disabled_at column exists
-- SELECT disabled_at FROM profiles LIMIT 1;

-- Verify admin_activity_log table exists
-- SELECT COUNT(*) FROM admin_activity_log;

-- Test helper functions
-- SELECT is_admin();
-- SELECT is_super_admin();

-- =====================================================
-- NOTES
-- =====================================================
-- 1. This migration must be run AFTER migration 002 (parent-linking-codes)
-- 2. After running this migration, you can promote your first super_admin:
--    UPDATE profiles SET role = 'super_admin' WHERE user_id = 'YOUR_USER_ID';
-- 3. All admin operations are logged to admin_activity_log
-- 4. Last super_admin is protected from demotion and suspension
-- 5. Admins cannot suspend themselves
-- =====================================================

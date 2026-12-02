-- ============================================================================
-- Fix linking_audit column references
-- The table uses 'action', not 'action_type'
-- ============================================================================

-- Fix generate_linking_code function
CREATE OR REPLACE FUNCTION generate_linking_code(p_student_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_plain_code TEXT;
    v_student_name TEXT;
BEGIN
    -- Check if caller is staff
    IF NOT is_staff() THEN
        RAISE EXCEPTION 'Only staff members can generate linking codes';
    END IF;
    
    -- Get student name for logging
    SELECT name INTO v_student_name FROM profiles WHERE id = p_student_id;
    
    -- Generate random 6-character code
    v_plain_code := upper(substring(md5(random()::text) from 1 for 6));
    
    -- Store hashed version
    INSERT INTO linking_codes (
        student_id,
        code_hash,
        generated_by,
        expires_at
    ) VALUES (
        p_student_id,
        crypt(v_plain_code, gen_salt('bf')),
        auth.uid(),
        NOW() + INTERVAL '24 hours'
    );
    
    -- Log to linking_audit (uses 'action' not 'action_type')
    INSERT INTO linking_audit (
        action,
        student_id,
        performed_by,
        metadata
    ) VALUES (
        'code_generated',
        p_student_id,
        auth.uid(),
        jsonb_build_object('expires_at', NOW() + INTERVAL '24 hours')
    );
    
    -- Log to admin_activity_log
    PERFORM log_admin_activity(
        'linking_code_generated',
        p_student_id,
        jsonb_build_object('expires_at', NOW() + INTERVAL '24 hours'),
        format('Generated linking code for %s', v_student_name)
    );
    
    RETURN v_plain_code;
END;
$$;

-- Fix revoke_linking_code function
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
    SELECT lc.student_id, p.name
    INTO v_student_id, v_student_name
    FROM linking_codes lc
    JOIN profiles p ON lc.student_id = p.id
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
    
    -- Log to linking_audit (uses 'action' not 'action_type')
    INSERT INTO linking_audit (
        action,
        student_id,
        linking_code_id,
        performed_by
    ) VALUES (
        'code_revoked',
        v_student_id,
        p_code_id,
        auth.uid()
    );
    
    -- Log to admin_activity_log
    PERFORM log_admin_activity(
        'linking_code_revoked',
        v_student_id,
        jsonb_build_object('code_id', p_code_id),
        format('Revoked linking code for %s', v_student_name)
    );
    
    RETURN TRUE;
END;
$$;

-- Fix link_parent_student function
CREATE OR REPLACE FUNCTION link_parent_student(p_parent_id UUID, p_student_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_parent_name TEXT;
    v_student_name TEXT;
BEGIN
    -- Check if caller is admin
    IF NOT is_admin() THEN
        RAISE EXCEPTION 'Only admins can manually link parents and students';
    END IF;
    
    -- Check if link already exists
    IF EXISTS (
        SELECT 1 FROM parent_students
        WHERE parent_id = p_parent_id AND student_id = p_student_id
    ) THEN
        RETURN FALSE;
    END IF;
    
    -- Get names for logging
    SELECT name INTO v_parent_name FROM profiles WHERE id = p_parent_id;
    SELECT name INTO v_student_name FROM profiles WHERE id = p_student_id;
    
    -- Create the link
    INSERT INTO parent_students (parent_id, student_id)
    VALUES (p_parent_id, p_student_id);
    
    -- Log to linking_audit (uses 'action' not 'action_type')
    INSERT INTO linking_audit (
        action,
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
    
    -- Log to admin_activity_log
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

-- Fix remove_parent_student_link function
CREATE OR REPLACE FUNCTION remove_parent_student_link(p_parent_id UUID, p_student_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_parent_name TEXT;
    v_student_name TEXT;
BEGIN
    -- Check if caller is admin
    IF NOT is_admin() THEN
        RAISE EXCEPTION 'Only admins can remove parent-student links';
    END IF;
    
    -- Get names for logging
    SELECT name INTO v_parent_name FROM profiles WHERE id = p_parent_id;
    SELECT name INTO v_student_name FROM profiles WHERE id = p_student_id;
    
    -- Remove the link
    DELETE FROM parent_students
    WHERE parent_id = p_parent_id AND student_id = p_student_id;
    
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    -- Log to linking_audit (uses 'action' not 'action_type')
    INSERT INTO linking_audit (
        action,
        parent_id,
        student_id,
        performed_by
    ) VALUES (
        'link_removed',
        p_parent_id,
        p_student_id,
        auth.uid()
    );
    
    -- Log to admin_activity_log
    PERFORM log_admin_activity(
        'parent_unlinked',
        p_parent_id,
        jsonb_build_object('student_id', p_student_id),
        format('Removed link between parent %s and student %s', v_parent_name, v_student_name)
    );
    
    RETURN TRUE;
END;
$$;

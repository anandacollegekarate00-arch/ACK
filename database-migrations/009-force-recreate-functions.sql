-- ============================================================================
-- FORCE RECREATE - Drop and recreate all functions
-- This ensures the old versions are completely removed
-- ============================================================================

-- Drop all 4 functions first
DROP FUNCTION IF EXISTS link_parent_student(UUID, UUID);
DROP FUNCTION IF EXISTS remove_parent_student_link(UUID, UUID);
DROP FUNCTION IF EXISTS generate_linking_code(UUID);
DROP FUNCTION IF EXISTS revoke_linking_code(UUID);

-- Now recreate them with the correct column name

-- 1. link_parent_student - FIXED VERSION
CREATE FUNCTION link_parent_student(p_parent_id UUID, p_student_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_parent_name TEXT;
    v_student_name TEXT;
BEGIN
    IF NOT is_admin() THEN
        RAISE EXCEPTION 'Only admins can manually link parents and students';
    END IF;
    
    IF EXISTS (
        SELECT 1 FROM parent_students
        WHERE parent_id = p_parent_id AND student_id = p_student_id
    ) THEN
        RETURN FALSE;
    END IF;
    
    SELECT name INTO v_parent_name FROM profiles WHERE id = p_parent_id;
    SELECT name INTO v_student_name FROM profiles WHERE id = p_student_id;
    
    INSERT INTO parent_students (parent_id, student_id)
    VALUES (p_parent_id, p_student_id);
    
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
    
    PERFORM log_admin_activity(
        'parent_linked',
        p_parent_id,
        jsonb_build_object('student_id', p_student_id, 'method', 'manual'),
        format('Manually linked parent %s to student %s', v_parent_name, v_student_name)
    );
    
    RETURN TRUE;
END;
$$;

-- 2. remove_parent_student_link - FIXED VERSION
CREATE FUNCTION remove_parent_student_link(p_parent_id UUID, p_student_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_parent_name TEXT;
    v_student_name TEXT;
BEGIN
    IF NOT is_admin() THEN
        RAISE EXCEPTION 'Only admins can remove parent-student links';
    END IF;
    
    SELECT name INTO v_parent_name FROM profiles WHERE id = p_parent_id;
    SELECT name INTO v_student_name FROM profiles WHERE id = p_student_id;
    
    DELETE FROM parent_students
    WHERE parent_id = p_parent_id AND student_id = p_student_id;
    
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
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
    
    PERFORM log_admin_activity(
        'parent_unlinked',
        p_parent_id,
        jsonb_build_object('student_id', p_student_id),
        format('Removed link between parent %s and student %s', v_parent_name, v_student_name)
    );
    
    RETURN TRUE;
END;
$$;

-- 3. generate_linking_code - FIXED VERSION
CREATE FUNCTION generate_linking_code(p_student_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_plain_code TEXT;
    v_student_name TEXT;
BEGIN
    IF NOT is_staff() THEN
        RAISE EXCEPTION 'Only staff members can generate linking codes';
    END IF;
    
    SELECT name INTO v_student_name FROM profiles WHERE id = p_student_id;
    v_plain_code := upper(substring(md5(random()::text) from 1 for 6));
    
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
    
    PERFORM log_admin_activity(
        'linking_code_generated',
        p_student_id,
        jsonb_build_object('expires_at', NOW() + INTERVAL '24 hours'),
        format('Generated linking code for %s', v_student_name)
    );
    
    RETURN v_plain_code;
END;
$$;

-- 4. revoke_linking_code - FIXED VERSION
CREATE FUNCTION revoke_linking_code(p_code_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_student_id UUID;
    v_student_name TEXT;
BEGIN
    IF NOT is_staff() THEN
        RAISE EXCEPTION 'Only staff members can revoke linking codes';
    END IF;
    
    SELECT lc.student_id, p.name
    INTO v_student_id, v_student_name
    FROM linking_codes lc
    JOIN profiles p ON lc.student_id = p.id
    WHERE lc.id = p_code_id;
    
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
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
    
    PERFORM log_admin_activity(
        'linking_code_revoked',
        v_student_id,
        jsonb_build_object('code_id', p_code_id),
        format('Revoked linking code for %s', v_student_name)
    );
    
    RETURN TRUE;
END;
$$;

-- Verification
SELECT 'SUCCESS: All 4 functions dropped and recreated with correct column names!' as result;

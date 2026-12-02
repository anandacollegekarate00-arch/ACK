-- ============================================================================
-- QUICK FIX - Just fix the remove_parent_student_link function
-- This is the one causing the "action_type" error
-- ============================================================================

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
    
    -- Log to linking_audit (FIXED: uses 'action' not 'action_type')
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

-- Test that the function was created successfully
SELECT 'Function remove_parent_student_link updated successfully!' as status;

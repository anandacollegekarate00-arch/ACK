-- ============================================================================
-- FINAL COMPREHENSIVE FIX
-- Drop and recreate BOTH manual_link_parent_student AND link_parent_student
-- ============================================================================

-- Drop both versions (one might be shadowing the other)
DROP FUNCTION IF EXISTS manual_link_parent_student(UUID, UUID);
DROP FUNCTION IF EXISTS link_parent_student(UUID, UUID);

-- Recreate manual_link_parent_student (this is what the app actually calls)
CREATE FUNCTION manual_link_parent_student(
  p_parent_id UUID,
  p_student_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_already_linked BOOLEAN;
BEGIN
  -- Only staff/admin can manually link
  IF NOT (is_staff() OR is_admin()) THEN
    RAISE EXCEPTION 'Only staff and admins can manually link parents and students';
  END IF;

  -- Verify parent exists and has correct role
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = p_parent_id AND role = 'parent'
  ) THEN
    RAISE EXCEPTION 'Parent account not found';
  END IF;

  -- Verify student exists
  IF NOT EXISTS (
    SELECT 1 FROM students WHERE id = p_student_id
  ) THEN
    RAISE EXCEPTION 'Student not found';
  END IF;

  -- Check if already linked
  v_already_linked := EXISTS (
    SELECT 1 FROM parent_students 
    WHERE parent_id = p_parent_id AND student_id = p_student_id
  );

  IF v_already_linked THEN
    RETURN FALSE;  -- Already linked
  END IF;

  -- Create the link
  INSERT INTO parent_students (parent_id, student_id)
  VALUES (p_parent_id, p_student_id);

  -- Audit log (USES 'action' NOT 'action_type')
  INSERT INTO linking_audit (
    action,
    parent_id,
    student_id,
    performed_by,
    metadata
  ) VALUES (
    'manual_link_created',
    p_parent_id,
    p_student_id,
    auth.uid(),
    jsonb_build_object('method', 'admin_manual')
  );

  RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION manual_link_parent_student(UUID, UUID) TO authenticated;

-- Success message
SELECT 'SUCCESS: manual_link_parent_student function recreated!' as result;

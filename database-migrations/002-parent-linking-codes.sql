-- ============================================================================
-- PARENT-STUDENT LINKING WITH SECURE CODES
-- Migration: 002
-- Date: 2024-05-21
-- Description: Implements admin-controlled parent-student linking system with
--              secure codes, 24-hour expiration, audit trail, and RLS policies
-- ============================================================================

-- ============================================================================
-- TABLE: linking_codes
-- Stores admin-generated codes for parent-student linking
-- ============================================================================

CREATE TABLE IF NOT EXISTS linking_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash TEXT NOT NULL UNIQUE,  -- bcrypt hash of the code (never store plain)
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  redeemed_at TIMESTAMPTZ,
  redeemed_by UUID REFERENCES profiles(id),
  is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
  revoked_at TIMESTAMPTZ,
  revoked_by UUID REFERENCES profiles(id),
  
  -- Constraints
  CONSTRAINT valid_expiry CHECK (expires_at > created_at),
  CONSTRAINT revoked_needs_time CHECK (is_revoked = FALSE OR revoked_at IS NOT NULL),
  CONSTRAINT redeemed_needs_time CHECK (redeemed_by IS NULL OR redeemed_at IS NOT NULL)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_linking_codes_student_id ON linking_codes(student_id);
CREATE INDEX IF NOT EXISTS idx_linking_codes_code_hash ON linking_codes(code_hash);
CREATE INDEX IF NOT EXISTS idx_linking_codes_expires_at ON linking_codes(expires_at);
CREATE INDEX IF NOT EXISTS idx_linking_codes_active 
  ON linking_codes(student_id, expires_at) 
  WHERE redeemed_at IS NULL AND is_revoked = FALSE;

-- Enable RLS
ALTER TABLE linking_codes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for linking_codes
CREATE POLICY "Staff can manage all linking codes"
  ON linking_codes FOR ALL
  USING (is_staff())
  WITH CHECK (is_staff());

CREATE POLICY "Parents can redeem codes (read-only during redemption)"
  ON linking_codes FOR SELECT
  USING (
    auth.role() = 'authenticated' 
    AND redeemed_at IS NULL 
    AND is_revoked = FALSE 
    AND expires_at > NOW()
  );

COMMENT ON TABLE linking_codes IS 
  'Stores secure linking codes for parent-student relationships. Admin-generated only.';


-- ============================================================================
-- TABLE: linking_audit
-- Complete audit trail for all linking operations
-- ============================================================================

CREATE TABLE IF NOT EXISTS linking_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL CHECK (action IN (
    'code_generated',
    'code_redeemed', 
    'code_revoked',
    'code_expired',
    'manual_link_created',
    'link_removed',
    'redemption_failed'
  )),
  parent_id UUID REFERENCES profiles(id),
  student_id UUID REFERENCES students(id),
  linking_code_id UUID REFERENCES linking_codes(id),
  performed_by UUID NOT NULL REFERENCES profiles(id),
  performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB,  -- Additional context (IP, user agent, error details, etc.)
  
  CONSTRAINT audit_needs_student CHECK (
    action IN ('code_generated', 'code_redeemed', 'code_revoked', 
               'manual_link_created', 'link_removed') 
    OR student_id IS NOT NULL
  )
);

-- Indexes for audit queries
CREATE INDEX IF NOT EXISTS idx_linking_audit_parent_id ON linking_audit(parent_id);
CREATE INDEX IF NOT EXISTS idx_linking_audit_student_id ON linking_audit(student_id);
CREATE INDEX IF NOT EXISTS idx_linking_audit_performed_at ON linking_audit(performed_at DESC);
CREATE INDEX IF NOT EXISTS idx_linking_audit_action ON linking_audit(action);

-- Enable RLS
ALTER TABLE linking_audit ENABLE ROW LEVEL SECURITY;

-- RLS Policies for linking_audit
CREATE POLICY "Staff can view all audit logs"
  ON linking_audit FOR SELECT
  USING (is_staff());

CREATE POLICY "Parents can view their own linking history"
  ON linking_audit FOR SELECT
  USING (
    parent_id = auth.uid() 
    OR performed_by = auth.uid()
  );

COMMENT ON TABLE linking_audit IS 
  'Complete audit trail for parent-student linking operations';


-- ============================================================================
-- FUNCTION: generate_linking_code
-- Admin function to generate a new secure linking code
-- ============================================================================

CREATE OR REPLACE FUNCTION generate_linking_code(
  p_student_id UUID
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code TEXT;
  v_code_hash TEXT;
  v_code_id UUID;
BEGIN
  -- Only staff can generate codes
  IF NOT is_staff() THEN
    RAISE EXCEPTION 'Only coaches and captains can generate linking codes';
  END IF;

  -- Verify student exists
  IF NOT EXISTS (SELECT 1 FROM students WHERE id = p_student_id) THEN
    RAISE EXCEPTION 'Student not found';
  END IF;

  -- Generate 8-character alphanumeric code (uppercase for readability)
  -- Format: XXXX-XXXX for easy sharing
  v_code := UPPER(SUBSTRING(MD5(gen_random_uuid()::TEXT) FROM 1 FOR 4)) || '-' ||
            UPPER(SUBSTRING(MD5(gen_random_uuid()::TEXT) FROM 1 FOR 4));

  -- Hash the code with bcrypt (never store plain text)
  v_code_hash := extensions.crypt(v_code, extensions.gen_salt('bf'));

  -- Insert the code
  INSERT INTO linking_codes (
    code_hash,
    student_id,
    created_by
  ) VALUES (
    v_code_hash,
    p_student_id,
    auth.uid()
  )
  RETURNING id INTO v_code_id;

  -- Audit log
  INSERT INTO linking_audit (
    action,
    student_id,
    linking_code_id,
    performed_by,
    metadata
  ) VALUES (
    'code_generated',
    p_student_id,
    v_code_id,
    auth.uid(),
    jsonb_build_object(
      'code_id', v_code_id,
      'expires_at', NOW() + INTERVAL '24 hours'
    )
  );

  -- Return the plain code (shown only once)
  RETURN v_code;
END;
$$;

GRANT EXECUTE ON FUNCTION generate_linking_code(UUID) TO authenticated;

COMMENT ON FUNCTION generate_linking_code(UUID) IS 
  'Admin-only: Generates a secure 24-hour linking code for a student';


-- ============================================================================
-- FUNCTION: redeem_linking_code
-- Parent function to redeem a code and link to a student
-- ============================================================================

CREATE OR REPLACE FUNCTION redeem_linking_code(
  p_code TEXT,
  p_parent_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code_record RECORD;
  v_student_id UUID;
  v_already_linked BOOLEAN;
  v_link_created BOOLEAN := FALSE;
BEGIN
  -- Only authenticated users can redeem codes
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Parent can only redeem for themselves
  IF p_parent_id != auth.uid() THEN
    RAISE EXCEPTION 'You can only redeem codes for your own account';
  END IF;

  -- Verify user is a parent
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = p_parent_id AND role = 'parent'
  ) THEN
    RAISE EXCEPTION 'Only parent accounts can redeem linking codes';
  END IF;

  -- Normalize code (remove spaces, uppercase)
  p_code := UPPER(REPLACE(p_code, ' ', ''));

  -- Find matching code by checking hash
  -- Use FOR UPDATE to lock the row and prevent race conditions
  SELECT lc.*, lc.student_id INTO v_code_record
  FROM linking_codes lc
  WHERE extensions.crypt(p_code, lc.code_hash) = lc.code_hash
    AND lc.redeemed_at IS NULL
    AND lc.is_revoked = FALSE
    AND lc.expires_at > NOW()
  FOR UPDATE
  LIMIT 1;

  -- Code not found or invalid
  IF v_code_record IS NULL THEN
    -- Audit failed attempt
    INSERT INTO linking_audit (
      action,
      parent_id,
      performed_by,
      metadata
    ) VALUES (
      'redemption_failed',
      p_parent_id,
      auth.uid(),
      jsonb_build_object(
        'reason', 'invalid_or_expired_code',
        'attempted_code', LEFT(p_code, 4) || '****'
      )
    );
    
    RAISE EXCEPTION 'Invalid or expired linking code';
  END IF;

  v_student_id := v_code_record.student_id;

  -- Check if already linked
  v_already_linked := EXISTS (
    SELECT 1 FROM parent_students 
    WHERE parent_id = p_parent_id AND student_id = v_student_id
  );

  -- Create link if not already linked
  IF NOT v_already_linked THEN
    INSERT INTO parent_students (parent_id, student_id)
    VALUES (p_parent_id, v_student_id);
    v_link_created := TRUE;
  END IF;

  -- Mark code as redeemed (even if already linked)
  UPDATE linking_codes
  SET redeemed_at = NOW(),
      redeemed_by = p_parent_id
  WHERE id = v_code_record.id;

  -- Audit successful redemption
  INSERT INTO linking_audit (
    action,
    parent_id,
    student_id,
    linking_code_id,
    performed_by,
    metadata
  ) VALUES (
    'code_redeemed',
    p_parent_id,
    v_student_id,
    v_code_record.id,
    auth.uid(),
    jsonb_build_object(
      'link_created', v_link_created,
      'was_already_linked', v_already_linked
    )
  );

  -- Return success with details
  RETURN jsonb_build_object(
    'success', TRUE,
    'student_id', v_student_id,
    'link_created', v_link_created,
    'was_already_linked', v_already_linked
  );
END;
$$;

GRANT EXECUTE ON FUNCTION redeem_linking_code(TEXT, UUID) TO authenticated;

COMMENT ON FUNCTION redeem_linking_code(TEXT, UUID) IS 
  'Parent-only: Redeems a linking code to establish parent-student relationship';


-- ============================================================================
-- FUNCTION: revoke_linking_code
-- Admin function to revoke an unused code
-- ============================================================================

CREATE OR REPLACE FUNCTION revoke_linking_code(
  p_code_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code_record RECORD;
BEGIN
  -- Only staff can revoke codes
  IF NOT is_staff() THEN
    RAISE EXCEPTION 'Only coaches and captains can revoke linking codes';
  END IF;

  -- Get code details
  SELECT * INTO v_code_record
  FROM linking_codes
  WHERE id = p_code_id
  FOR UPDATE;

  IF v_code_record IS NULL THEN
    RAISE EXCEPTION 'Linking code not found';
  END IF;

  IF v_code_record.redeemed_at IS NOT NULL THEN
    RAISE EXCEPTION 'Cannot revoke an already redeemed code';
  END IF;

  IF v_code_record.is_revoked THEN
    RETURN FALSE;  -- Already revoked
  END IF;

  -- Revoke the code
  UPDATE linking_codes
  SET is_revoked = TRUE,
      revoked_at = NOW(),
      revoked_by = auth.uid()
  WHERE id = p_code_id;

  -- Audit log
  INSERT INTO linking_audit (
    action,
    student_id,
    linking_code_id,
    performed_by,
    metadata
  ) VALUES (
    'code_revoked',
    v_code_record.student_id,
    p_code_id,
    auth.uid(),
    jsonb_build_object(
      'reason', 'admin_revoked'
    )
  );

  RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION revoke_linking_code(UUID) TO authenticated;

COMMENT ON FUNCTION revoke_linking_code(UUID) IS 
  'Admin-only: Revokes an unused linking code before expiration';


-- ============================================================================
-- FUNCTION: manual_link_parent_student
-- Admin function to manually link parent to student without code
-- ============================================================================

CREATE OR REPLACE FUNCTION manual_link_parent_student(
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
  -- Only staff can manually link
  IF NOT is_staff() THEN
    RAISE EXCEPTION 'Only coaches and captains can manually link parents and students';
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

  -- Audit log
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
    jsonb_build_object(
      'method', 'admin_manual'
    )
  );

  RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION manual_link_parent_student(UUID, UUID) TO authenticated;

COMMENT ON FUNCTION manual_link_parent_student(UUID, UUID) IS 
  'Admin-only: Manually links a parent to a student without a code';


-- ============================================================================
-- FUNCTION: remove_parent_student_link
-- Admin function to remove a parent-student link
-- ============================================================================

CREATE OR REPLACE FUNCTION remove_parent_student_link(
  p_parent_id UUID,
  p_student_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_link_existed BOOLEAN;
BEGIN
  -- Only staff can remove links
  IF NOT is_staff() THEN
    RAISE EXCEPTION 'Only coaches and captains can remove parent-student links';
  END IF;

  -- Check if link exists
  v_link_existed := EXISTS (
    SELECT 1 FROM parent_students 
    WHERE parent_id = p_parent_id AND student_id = p_student_id
  );

  IF NOT v_link_existed THEN
    RETURN FALSE;  -- Link doesn't exist
  END IF;

  -- Remove the link
  DELETE FROM parent_students
  WHERE parent_id = p_parent_id AND student_id = p_student_id;

  -- Audit log
  INSERT INTO linking_audit (
    action,
    parent_id,
    student_id,
    performed_by,
    metadata
  ) VALUES (
    'link_removed',
    p_parent_id,
    p_student_id,
    auth.uid(),
    jsonb_build_object(
      'removed_by', 'admin'
    )
  );

  RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION remove_parent_student_link(UUID, UUID) TO authenticated;

COMMENT ON FUNCTION remove_parent_student_link(UUID, UUID) IS 
  'Admin-only: Removes a parent-student relationship';


-- ============================================================================
-- FUNCTION: get_active_linking_codes
-- Admin function to view all active codes for a student
-- ============================================================================

CREATE OR REPLACE FUNCTION get_active_linking_codes(
  p_student_id UUID
)
RETURNS TABLE (
  id UUID,
  student_id UUID,
  created_by_name TEXT,
  created_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  is_expired BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only staff can view codes
  IF NOT is_staff() THEN
    RAISE EXCEPTION 'Only coaches and captains can view linking codes';
  END IF;

  RETURN QUERY
  SELECT 
    lc.id,
    lc.student_id,
    p.name AS created_by_name,
    lc.created_at,
    lc.expires_at,
    (lc.expires_at <= NOW()) AS is_expired
  FROM linking_codes lc
  JOIN profiles p ON p.id = lc.created_by
  WHERE lc.student_id = p_student_id
    AND lc.redeemed_at IS NULL
    AND lc.is_revoked = FALSE
  ORDER BY lc.created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION get_active_linking_codes(UUID) TO authenticated;

COMMENT ON FUNCTION get_active_linking_codes(UUID) IS 
  'Admin-only: Lists all active (unredeemed, non-revoked) codes for a student';


-- ============================================================================
-- FUNCTION: cleanup_expired_codes
-- Scheduled function to mark expired codes in audit log
-- ============================================================================

CREATE OR REPLACE FUNCTION cleanup_expired_codes()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expired_count INTEGER;
BEGIN
  -- Mark all expired codes that haven't been audited yet
  WITH expired_codes AS (
    SELECT lc.id, lc.student_id
    FROM linking_codes lc
    WHERE lc.expires_at <= NOW()
      AND lc.redeemed_at IS NULL
      AND lc.is_revoked = FALSE
      AND NOT EXISTS (
        SELECT 1 FROM linking_audit la
        WHERE la.linking_code_id = lc.id
          AND la.action = 'code_expired'
      )
  )
  INSERT INTO linking_audit (
    action,
    student_id,
    linking_code_id,
    performed_by,
    metadata
  )
  SELECT 
    'code_expired',
    ec.student_id,
    ec.id,
    (SELECT id FROM profiles WHERE role IN ('coach', 'captain') LIMIT 1),  -- System action
    jsonb_build_object('expired_at', NOW())
  FROM expired_codes ec;

  GET DIAGNOSTICS v_expired_count = ROW_COUNT;

  RETURN v_expired_count;
END;
$$;

GRANT EXECUTE ON FUNCTION cleanup_expired_codes() TO postgres;

COMMENT ON FUNCTION cleanup_expired_codes() IS 
  'Scheduled: Marks expired codes in audit trail. Run via cron or pg_cron.';


-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Summary comment
COMMENT ON SCHEMA public IS 
  'ACK Web Database - Migration 002 (Parent Linking Codes) applied successfully';

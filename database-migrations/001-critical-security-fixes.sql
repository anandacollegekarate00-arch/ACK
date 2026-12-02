-- ============================================================================
-- CRITICAL SECURITY & DATA INTEGRITY FIXES
-- Migration: 001
-- Date: 2024-05-20
-- Description: Implements server-side permission enforcement, fixes schema 
--              constraints, and migrates parent-student linking system
-- ============================================================================

-- ============================================================================
-- CRITICAL-2: Fix Role CHECK Constraint
-- ============================================================================
-- Current constraint only allows ('coach', 'captain', 'parent')
-- But application creates 'senior_player' accounts
-- This fix adds 'senior_player' to the allowed roles

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('coach', 'captain', 'senior_player', 'parent'));

COMMENT ON CONSTRAINT profiles_role_check ON profiles IS 
  'Allows coach, captain, senior_player, and parent roles';


-- ============================================================================
-- CRITICAL-3: Migrate Parent-Student Linking to Junction Table
-- ============================================================================

-- Step 1: Create parent_students junction table if it doesn't exist
CREATE TABLE IF NOT EXISTS parent_students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(parent_id, student_id)
);

-- Enable RLS on junction table
ALTER TABLE parent_students ENABLE ROW LEVEL SECURITY;

-- Step 2: Migrate existing legacy links from profiles.student_id
INSERT INTO parent_students (parent_id, student_id)
SELECT id, student_id FROM profiles 
WHERE role = 'parent' AND student_id IS NOT NULL
ON CONFLICT (parent_id, student_id) DO NOTHING;

-- Step 3: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_parent_students_parent_id 
  ON parent_students(parent_id);
CREATE INDEX IF NOT EXISTS idx_parent_students_student_id 
  ON parent_students(student_id);

-- Step 4: Update is_parent_of() helper to check junction table
CREATE OR REPLACE FUNCTION is_parent_of(student_id_to_check UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM parent_students ps
    JOIN profiles p ON p.id = ps.parent_id
    WHERE ps.parent_id = auth.uid()
      AND ps.student_id = student_id_to_check
      AND p.role = 'parent'
  );
$$;

GRANT EXECUTE ON FUNCTION is_parent_of(UUID) TO authenticated;

COMMENT ON FUNCTION is_parent_of(UUID) IS 
  'Returns TRUE if the authenticated user is a parent linked to the specified student';

-- Step 5: RLS policies for parent_students junction table
CREATE POLICY "Staff can manage parent-student links"
  ON parent_students FOR ALL
  USING (is_staff())
  WITH CHECK (is_staff());

CREATE POLICY "Parents can view their own links"
  ON parent_students FOR SELECT
  USING (parent_id = auth.uid());

-- Step 6: Drop legacy student_id column from profiles
-- (Commented out for safety - run manually after verifying migration)
-- ALTER TABLE profiles DROP COLUMN IF EXISTS student_id;


-- ============================================================================
-- CRITICAL-1: Server-Side Permission Enforcement for Senior Players
-- ============================================================================

-- Create helper function to check user permissions
CREATE OR REPLACE FUNCTION has_permission(perm_name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    CASE
      -- Coaches and captains have all permissions
      WHEN is_staff() THEN TRUE
      -- Senior players: check user_permissions table
      WHEN EXISTS (
        SELECT 1 FROM profiles p
        JOIN user_permissions up ON up.user_id = p.id
        WHERE p.id = auth.uid()
          AND p.role = 'senior_player'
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

GRANT EXECUTE ON FUNCTION has_permission(TEXT) TO authenticated;

COMMENT ON FUNCTION has_permission(TEXT) IS 
  'Returns TRUE if user has the specified permission. Checks role and user_permissions table.';

-- Update ATTENDANCE policies to enforce permissions
DROP POLICY IF EXISTS "Staff can manage attendance" ON attendance;
DROP POLICY IF EXISTS "Coaches can manage attendance" ON attendance;

CREATE POLICY "Authorized users can mark attendance"
  ON attendance FOR INSERT
  WITH CHECK (has_permission('can_mark_attendance'));

CREATE POLICY "Authorized users can update attendance"
  ON attendance FOR UPDATE
  USING (has_permission('can_mark_attendance'))
  WITH CHECK (has_permission('can_mark_attendance'));

CREATE POLICY "Authorized users can delete attendance"
  ON attendance FOR DELETE
  USING (has_permission('can_mark_attendance'));

-- Update STUDENTS policies to enforce permissions
DROP POLICY IF EXISTS "Staff can manage all students" ON students;
DROP POLICY IF EXISTS "Coaches can manage all students" ON students;

CREATE POLICY "Authorized users can add students"
  ON students FOR INSERT
  WITH CHECK (has_permission('can_manage_students'));

CREATE POLICY "Authorized users can update students"
  ON students FOR UPDATE
  USING (has_permission('can_manage_students'))
  WITH CHECK (has_permission('can_manage_students'));

CREATE POLICY "Authorized users can delete students"
  ON students FOR DELETE
  USING (has_permission('can_manage_students'));

-- Update ACHIEVEMENTS policies to enforce permissions
DROP POLICY IF EXISTS "Staff can manage achievements" ON achievements;
DROP POLICY IF EXISTS "Coaches can manage achievements" ON achievements;

CREATE POLICY "Authorized users can add achievements"
  ON achievements FOR INSERT
  WITH CHECK (has_permission('can_add_achievements'));

CREATE POLICY "Authorized users can update achievements"
  ON achievements FOR UPDATE
  USING (has_permission('can_add_achievements'))
  WITH CHECK (has_permission('can_add_achievements'));

CREATE POLICY "Authorized users can delete achievements"
  ON achievements FOR DELETE
  USING (has_permission('can_add_achievements'));

-- Update TOURNAMENT EVENT REGISTRATIONS policies
DROP POLICY IF EXISTS "Staff can manage event registrations" ON event_registrations;

CREATE POLICY "Authorized users can register for tournaments"
  ON event_registrations FOR INSERT
  WITH CHECK (has_permission('can_register_tournaments'));

CREATE POLICY "Authorized users can update registrations"
  ON event_registrations FOR UPDATE
  USING (has_permission('can_register_tournaments'))
  WITH CHECK (has_permission('can_register_tournaments'));

CREATE POLICY "Authorized users can delete registrations"
  ON event_registrations FOR DELETE
  USING (has_permission('can_register_tournaments'));

-- Keep existing SELECT policies unchanged (all authenticated users can view)
CREATE POLICY "Authenticated users can view students"
  ON students FOR SELECT
  USING (auth.uid() IS NOT NULL OR is_parent_of(id));

CREATE POLICY "Authenticated users can view attendance"
  ON attendance FOR SELECT
  USING (auth.uid() IS NOT NULL OR is_parent_of(student_id));

CREATE POLICY "Authenticated users can view achievements"
  ON achievements FOR SELECT
  USING (auth.uid() IS NOT NULL OR is_parent_of(student_id));

CREATE POLICY "Authenticated users can view registrations"
  ON event_registrations FOR SELECT
  USING (auth.uid() IS NOT NULL);


-- ============================================================================
-- HIGH-2: Performance Optimization - Add Missing Indexes
-- ============================================================================

-- Composite index for date-session attendance queries
-- Used by: AttendanceView filtered by date + session
CREATE INDEX IF NOT EXISTS idx_attendance_date_session 
  ON attendance(date, session_id) 
  WHERE session_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_attendance_date_general
  ON attendance(date)
  WHERE session_id IS NULL;

-- Partial index for active students (most common filter)
-- Used by: Student roster views, attendance marking
CREATE INDEX IF NOT EXISTS idx_students_active 
  ON students(id, name, admission_id, belt, grade) 
  WHERE left_at IS NULL;

-- Index for former students queries
CREATE INDEX IF NOT EXISTS idx_students_former
  ON students(id, name, admission_id, left_at)
  WHERE left_at IS NOT NULL;

-- Composite index for attendance lookups by student + date
-- Already exists: idx_attendance_student_date
-- Verify it exists:
CREATE INDEX IF NOT EXISTS idx_attendance_student_date 
  ON attendance(student_id, date);

COMMENT ON INDEX idx_attendance_date_session IS 
  'Optimizes attendance queries filtered by date and session';
COMMENT ON INDEX idx_students_active IS 
  'Optimizes active student roster queries (most common filter)';


-- ============================================================================
-- HIGH-3: Bulk Attendance Operations - PostgreSQL RPC
-- ============================================================================

-- Create stored procedure for bulk upsert attendance
CREATE OR REPLACE FUNCTION bulk_mark_attendance(
  attendance_records JSONB
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Verify caller has permission
  IF NOT has_permission('can_mark_attendance') THEN
    RAISE EXCEPTION 'Permission denied: User does not have can_mark_attendance permission';
  END IF;

  -- Perform bulk upsert
  INSERT INTO attendance (student_id, date, session_id, status, marked_by, notes)
  SELECT 
    (record->>'student_id')::uuid,
    (record->>'date')::date,
    NULLIF((record->>'session_id')::text, '')::uuid,
    (record->>'status')::text,
    NULLIF((record->>'marked_by')::text, '')::uuid,
    NULLIF((record->>'notes')::text, '')
  FROM jsonb_array_elements(attendance_records) AS record
  ON CONFLICT (student_id, date, COALESCE(session_id, '00000000-0000-0000-0000-000000000000'::uuid))
  DO UPDATE SET
    status = EXCLUDED.status,
    marked_by = EXCLUDED.marked_by,
    notes = EXCLUDED.notes;
END;
$$;

GRANT EXECUTE ON FUNCTION bulk_mark_attendance(JSONB) TO authenticated;

COMMENT ON FUNCTION bulk_mark_attendance(JSONB) IS 
  'Bulk upsert attendance records. Performs single-query operation for better performance.';


-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Check role constraint is updated
SELECT conname, contype, pg_get_constraintdef(oid) 
FROM pg_constraint 
WHERE conname = 'profiles_role_check';

-- Count migrated parent-student links
SELECT COUNT(*) as migrated_links FROM parent_students;

-- Verify indexes exist
SELECT schemaname, tablename, indexname 
FROM pg_indexes 
WHERE tablename IN ('attendance', 'students', 'parent_students')
ORDER BY tablename, indexname;

-- Test permission helper (should return TRUE for coaches)
SELECT has_permission('can_mark_attendance') as can_mark;


-- ============================================================================
-- ROLLBACK INSTRUCTIONS (IF NEEDED)
-- ============================================================================

/*
-- To rollback this migration:

-- 1. Drop new RLS policies
DROP POLICY IF EXISTS "Authorized users can mark attendance" ON attendance;
DROP POLICY IF EXISTS "Authorized users can update attendance" ON attendance;
DROP POLICY IF EXISTS "Authorized users can delete attendance" ON attendance;
DROP POLICY IF EXISTS "Authorized users can add students" ON students;
DROP POLICY IF EXISTS "Authorized users can update students" ON students;
DROP POLICY IF EXISTS "Authorized users can delete students" ON students;
-- ... (drop all new policies)

-- 2. Recreate old policies
CREATE POLICY "Staff can manage attendance"
  ON attendance FOR ALL
  USING (is_staff())
  WITH CHECK (is_staff());
-- ... (recreate old policies)

-- 3. Drop new functions
DROP FUNCTION IF EXISTS has_permission(TEXT);
DROP FUNCTION IF EXISTS bulk_mark_attendance(JSONB);

-- 4. Revert role constraint (DO NOT DO THIS if senior_player accounts exist!)
-- ALTER TABLE profiles DROP CONSTRAINT profiles_role_check;
-- ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
--   CHECK (role IN ('coach', 'captain', 'parent'));

-- 5. Drop new indexes (optional - they don't hurt)
-- DROP INDEX IF EXISTS idx_attendance_date_session;
-- DROP INDEX IF EXISTS idx_students_active;
*/

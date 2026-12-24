-- Superseded by supabase/migrations/0023_reconcile_roles_security_and_parent_changes.sql
-- Kept updated here for reference only; apply 0023 in Supabase.
--
-- Fixed bugs from the original draft:
--   1. Replaced UNIQUE (..., status) with a partial unique index WHERE status = 'pending'
--      so parents can re-submit after an approved/rejected request.
--   2. Cast dob to DATE on UPDATE in submit_child_info_change / approve_change_request.
--   3. Used IS NOT DISTINCT FROM for NULL-safe change checks.
--   4. Added get_all_change_requests(p_status TEXT DEFAULT NULL) for staff/admin review.
--   5. Revoked EXECUTE from PUBLIC/anon on SECURITY DEFINER RPCs.

CREATE TABLE IF NOT EXISTS public.parent_change_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  field_name TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewer_notes TEXT,
  CONSTRAINT valid_field_name CHECK (
    field_name IN (
      'guardian_name',
      'guardian_phone',
      'guardian_whatsapp',
      'guardian_email',
      'guardian_address',
      'name',
      'full_name',
      'dob',
      'grade',
      'birth_cert_no',
      'nic'
    )
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_pending_change_request
  ON public.parent_change_requests (parent_id, student_id, field_name)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_change_requests_parent_id ON public.parent_change_requests(parent_id);
CREATE INDEX IF NOT EXISTS idx_change_requests_student_id ON public.parent_change_requests(student_id);
CREATE INDEX IF NOT EXISTS idx_change_requests_status ON public.parent_change_requests(status);
CREATE INDEX IF NOT EXISTS idx_change_requests_submitted_at ON public.parent_change_requests(submitted_at DESC);

ALTER TABLE public.parent_change_requests ENABLE ROW LEVEL SECURITY;

SELECT 'Use supabase/migrations/0023_reconcile_roles_security_and_parent_changes.sql to apply the full reconciled migration.' AS notice;

-- Migration 0027: Announcements Noticeboard & Belt Grading History
-- Safe to re-run (idempotent). Preserves all existing data.

-- ── 1. Announcements ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS announcements (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT        NOT NULL,
  body        TEXT        NOT NULL,
  pinned      BOOLEAN     NOT NULL DEFAULT FALSE,
  created_by  UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_announcements_pinned_created
  ON announcements(pinned DESC, created_at DESC);

ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can view announcements" ON announcements;
CREATE POLICY "Authenticated users can view announcements"
  ON announcements FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Staff can manage announcements" ON announcements;
CREATE POLICY "Staff can manage announcements"
  ON announcements FOR ALL
  USING (is_staff())
  WITH CHECK (is_staff());

-- ── 2. Belt Promotions History ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS belt_promotions (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id  UUID        NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  from_belt   TEXT,
  to_belt     TEXT        NOT NULL,
  promoted_at DATE        NOT NULL DEFAULT CURRENT_DATE,
  notes       TEXT,
  created_by  UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_belt_promotions_student_date
  ON belt_promotions(student_id, promoted_at DESC, created_at DESC);

ALTER TABLE belt_promotions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff can view all belt promotions" ON belt_promotions;
CREATE POLICY "Staff can view all belt promotions"
  ON belt_promotions FOR SELECT
  USING (is_staff());

DROP POLICY IF EXISTS "Parents can view linked child belt promotions" ON belt_promotions;
CREATE POLICY "Parents can view linked child belt promotions"
  ON belt_promotions FOR SELECT
  USING (is_parent_of(student_id));

DROP POLICY IF EXISTS "Staff can manage belt promotions" ON belt_promotions;
CREATE POLICY "Staff can manage belt promotions"
  ON belt_promotions FOR ALL
  USING (is_staff())
  WITH CHECK (is_staff());

-- ── 3. Realtime Publication (best-effort) ────────────────────────────────────
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE announcements;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE belt_promotions;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

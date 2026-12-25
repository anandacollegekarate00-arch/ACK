-- Migration 0024: Fix tournament schema bugs found in static audit
-- Safe and idempotent to run in Supabase SQL Editor.
--
-- Fixes:
-- 1. Adds missing `level` column on `tournament_series` (used by SeriesFormModal & TournamentFormModal).
-- 2. Adds missing `level` column on `tournaments` (used by TournamentFormModal & LevelBadge).
-- 3. Adds missing `team_size` column on `tournament_events` (used by TournamentEventFormModal).
-- 4. Changes `achievements.tournament_id` and `achievements.event_id` foreign keys from
--    ON DELETE CASCADE to ON DELETE SET NULL so deleting a tournament or event preserves
--    student medal history (matching the UI confirmation message).
-- 5. Ensures `achievements.placement` is nullable (same as migration 0019).

ALTER TABLE public.tournament_series
  ADD COLUMN IF NOT EXISTS level TEXT;

ALTER TABLE public.tournaments
  ADD COLUMN IF NOT EXISTS level TEXT;

ALTER TABLE public.tournament_events
  ADD COLUMN IF NOT EXISTS team_size INTEGER;

ALTER TABLE public.achievements
  ALTER COLUMN placement DROP NOT NULL;

-- Safely swap achievements.tournament_id FK to ON DELETE SET NULL
DO $$
DECLARE
  fk_name TEXT;
BEGIN
  SELECT tc.constraint_name INTO fk_name
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
   AND tc.table_schema = kcu.table_schema
  WHERE tc.table_schema = 'public'
    AND tc.table_name = 'achievements'
    AND tc.constraint_type = 'FOREIGN KEY'
    AND kcu.column_name = 'tournament_id'
  LIMIT 1;

  IF fk_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.achievements DROP CONSTRAINT %I', fk_name);
  END IF;

  ALTER TABLE public.achievements
    ADD CONSTRAINT achievements_tournament_id_fkey
    FOREIGN KEY (tournament_id) REFERENCES public.tournaments(id) ON DELETE SET NULL;
END;
$$;

-- Safely swap achievements.event_id FK to ON DELETE SET NULL
DO $$
DECLARE
  fk_name TEXT;
BEGIN
  SELECT tc.constraint_name INTO fk_name
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
   AND tc.table_schema = kcu.table_schema
  WHERE tc.table_schema = 'public'
    AND tc.table_name = 'achievements'
    AND tc.constraint_type = 'FOREIGN KEY'
    AND kcu.column_name = 'event_id'
  LIMIT 1;

  IF fk_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.achievements DROP CONSTRAINT %I', fk_name);
  END IF;

  ALTER TABLE public.achievements
    ADD CONSTRAINT achievements_event_id_fkey
    FOREIGN KEY (event_id) REFERENCES public.tournament_events(id) ON DELETE SET NULL;
END;
$$;

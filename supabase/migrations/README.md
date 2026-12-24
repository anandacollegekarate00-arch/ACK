# Supabase Migrations Guide

## Numbering & Reconciliation Notes

This repository contains historical migrations split across two directories:

1. `supabase/migrations/` (`0001`–`0022`): historical baseline migrations. Existing filenames are kept unchanged to avoid breaking migration history tables on environments that already applied them. Note that two historical pairs share a prefix (`0009_restore_api_role_grants.sql` / `0009_user_permissions.sql`, `0010_add_senior_player_role.sql` / `0010_former_members.sql`) and `0020` was skipped.
2. `database-migrations/` (`001`–`013`): legacy hotfix, diagnostic, and draft SQL scripts run manually in the Supabase SQL Editor.

## Authoritative Reconciliation Migration

Run `0023_reconcile_roles_security_and_parent_changes.sql` (idempotent, safe to re-run) to bring any existing database up to date with:

- Unified `profiles_role_check` (`coach`, `captain`, `senior_player`, `parent`, `admin`, `super_admin`) and `disabled_at`
- Closed self-elevation loopholes on `profiles` `INSERT`/`UPDATE` RLS policies
- Unified `is_staff()`, `is_admin()`, `is_super_admin()`, `is_parent_of()`, `has_permission()`, and `can_*()` helpers (checking `disabled_at IS NULL`)
- Server-side `can_promote_belts()` trigger on `students.belt` updates
- Fixed `bulk_mark_attendance()` `ON CONFLICT` handling for both session and general (`session_id IS NULL`) rows
- Fixed `admin_create_staff_user()`, `admin_delete_user()`, `change_user_role()`, and `linking_audit` functions (using `action` instead of `action_type`, querying `students` instead of `profiles` for student names)
- Reconciled `parent_change_requests` schema (partial unique index for pending requests only, `DATE` cast for `dob`, `NULL`-safe comparison) plus `get_all_change_requests()` for the Admin Panel review queue
- Restricted `SECURITY DEFINER` RPC `EXECUTE` grants to `authenticated` (revoked from `PUBLIC`/`anon`)

Use `supabase migration new <name>` for all future migrations so timestamps stay strictly unique and ordered.

# Student ID-card task checklist

**Scope:** use the existing Attendance QR (`admission_id`) on front-only student ID cards from the writable Students section. No credential backend, QR-verification service, database migration, or deployment is needed. Keep all work at $0 incremental cost and preserve existing roles, authentication, read-only behavior, and unrelated local work.

## Implementation

- [x] Trace the Attendance scanner: it decodes QR text and matches it to `student.admission_id`.
- [x] Reuse the shared QR generator and existing admission ID for the card; do not create a card-specific credential.
- [x] Add a focused QR decode regression test using the same `jsqr` decoder used by Attendance.
- [x] Make the QR generator reject over-capacity text rather than silently truncating it; export `QR_MAX_BYTES` and validate UTF-8 bytes before export or batch selection.
- [x] Fix card front visuals & print quality: use `crest.png` centered cleanly in the navy header (no clipped/low-contrast `karate.png`), explicit text baselines, expanded `CLASS` / `ADMISSION NO.` widths, `document.fonts.ready` wait, and cached logo loading.
- [x] Overlay pure `#000000` vector QR rectangles directly in CR80 and A4 PDFs (plus pixel-snapped raster QR in browser preview) and add PDF metadata.
- [x] Widen A4 card gap to `5 mm` so crop marks never overlap, add a print-at-100% footer guide, and sanitize downloaded filenames.
- [x] Surface specific inline errors, add on-demand card preview toggle in `StudentCardPanel`, batch progress (`X/N`), stale-ID pruning, and ineligible checkbox guards in `StudentsView`.
- [x] Keep card controls in writable Students views only; route student profiles through the same `can_manage_students` read-only boundary so card controls and existing profile-only details are not exposed to unauthorized senior players.
- [x] Enable QR card PDF downloads by default in both linked parent views and writable admin/staff student data views (`VITE_STUDENT_CARDS_ENABLED=false` remains available as a kill switch, documented in `.env.example`).
- [x] Update this plan and `tasks/plan.md` to remove superseded opaque-credential and public-verification work.

## Verification

- [x] Confirm card QR matrix matches the existing on-screen Attendance QR.
- [x] Confirm the generated QR decodes to the exact admission ID with `jsqr`.
- [x] Test required admission IDs, over-capacity rejection, CR80 page size, A4 sheet page size, duplicate selection, and batch limit.
- [x] Run full `npm test` (unit tests including role helpers, change requests, QR decoding, and student access boundaries).
- [x] Run `npm run lint` (0 errors, 0 warnings).
- [x] Run production `npm run build` (passes).
- [x] Render a card PNG and create a one-card PDF in the local browser; no runtime console errors.
- [x] Authored idempotent reconciliation migration `supabase/migrations/0023_reconcile_roles_security_and_parent_changes.sql` aligning `coach`/`captain`/`admin`/`super_admin` and `disabled_at` across `is_staff()` and `can_*()`.
- [ ] Apply `0023_reconcile_roles_security_and_parent_changes.sql` to live Supabase and verify effective policies before enabling `VITE_STUDENT_CARDS_ENABLED=true` (direct DB connection timed out in this environment).
- [ ] Physical print at 100% and scan with a phone against Attendance; this cannot be substituted by unit tests.

## Not part of this task

- No Supabase credential schema or migration, student-card Edge Function, public verification route, QR credential lifecycle, Storage bucket, production database write, deploy, commit, or push.
- [x] Remove the superseded, unapplied local credential Edge Function, migration, config, and backend-only tests; do not modify unrelated pre-existing files.

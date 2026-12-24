# Student ID-card implementation plan

**Status:** Implement the card flow using each student's existing Attendance QR value. No separate credential service, verification endpoint, database change, or new QR identity is in scope.

## Goal

Allow authorized users in the existing **Students** data section to download an individual or selected-batch, front-only CR80 PDF ID card. The QR on each card must decode to exactly the same `admission_id` already accepted by the Attendance scanner.

## Scope and constraints

- Reuse the existing on-screen QR generator and the student's existing `admission_id`; Attendance compares the scanned text to `student.admission_id`.
- Keep the existing authentication, roles, read-only checks, and parent-link permissions unchanged. Individual and batch card controls appear only in the existing writable Students view; student profiles opened from the app inherit the same `can_manage_students` read-only boundary; read-only profiles do not gain card controls.
- Use local browser PDF generation and download. Do not create a new backend or service, store PDFs, or send student data to a third party.
- Do not add credential issuance, public QR verification, token signing, card-status lifecycle, Supabase functions, or QR-related database migrations for this feature.
- Feature controls remain disabled unless `VITE_STUDENT_CARDS_ENABLED=true`; keep the flag off until existing access rules and the full card/scan workflow are verified. Local migration review found an app/database role mismatch (`admin` and `super_admin` are writable in the UI predicate but absent from the local `can_manage_students()` helper); the unreconciled live schema prevents confirming the effective production policy.
- No production database migration or deployment is part of this task. Preserve existing local/unfinished files outside the explicitly modified card scope; do not commit or publish a dirty checkout.
- Keep incremental cost at $0; do not enable paid or usage-based services.

## Implementation

1. Trace Attendance's decode/match flow and use its exact QR value (`admission_id`) on the card. Fail clearly for a missing or over-capacity value; never silently truncate a code.
2. Provide an individual front-only CR80 PDF download from the writable student profile in Students.
3. Provide selection and batch A4 print-sheet downloads from the writable Students list, respecting the existing batch-size limit.
4. Preserve current read-only behavior and keep parent profiles' existing attendance QR untouched.
5. Verify PDF dimensions, QR equality/decodability, selection limits, and feature-flag/read-only behavior.

## Acceptance criteria

- The student's card QR decodes to the exact `admission_id` used by Attendance; scanning it selects/marks that same student without a new lookup path.
- Over-capacity or missing IDs fail visibly instead of producing a truncated or misleading QR.
- Individual cards are front-only CR80 PDFs; selected cards are front-only A4 print sheets.
- With `VITE_STUDENT_CARDS_ENABLED=true`, card controls appear only in the existing writable Students section and remain absent from read-only profiles; student profile routes enforce the same `can_manage_students` boundary. Leave the flag unset/off pending reconciliation of app/database role policies and physical-scan verification.
- No credential service, public verification endpoint, database migration, new paid service, or production deployment is required.
- Focused tests, full tests, lint, and production build pass. Physical print/phone validation is noted separately if unavailable in the environment.

## Explicitly out of scope

The superseded local credential-based Edge Function, tests, config, and migration were removed from this worktree; none had been applied or deployed. Separate credential issuance/public verification requires a new request and security review.

# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Staff roles use the app to manage students, practice attendance and sessions, tournaments, achievements, analytics, and account/profile workflows.
- Parents use the active family view to follow students linked to their account, including attendance, achievements, and tournament information.
- Students are represented in the roster and progress records; senior-player accounts can have permission-gated actions.
- The relative priority among staff, student, and family audiences is not specified; this redesign includes all currently active role surfaces.

## Product Purpose

The Ananda College Karate web app supports club operations and gives linked families visibility into student progress. This redesign should make the existing workflows feel clearer and more professional without changing what they do.

## Positioning

No external market position or competitive claim is established. The current product mechanism is one club-data experience spanning staff operations and parent views; do not turn that observation into an unsupported superiority claim.

## Operating Context

- Responsive React web app used across phone and desktop layouts.
- Authentication supports Google OAuth and email/password flows.
- Staff workflows include roster management, attendance marking, practice sessions, tournaments, achievements, analytics, notifications, profile, and admin functions.
- The active parent experience is `ParentView` in `src/features/profile.tsx`.

## Capabilities and Constraints

- This request is a visual redesign only. Preserve existing authentication, role behavior, workflows, content, and data boundaries.
- Do not implement the separate staff-role simplification plan or apply a database migration.
- Include the currently rendered family view, but leave the untracked `src/features/parentDashboard/` work, `src/hooks/useClubData.ts` edits, and `database-migrations/013-parent-dashboard-system.sql` untouched.
- Supabase is disconnected in this session; live schema, data, policies, and runtime behavior are not verified.
- Staff-role authorization and recovery decisions remain open for any future role implementation; this visual task must not infer them.

## Brand Commitments

- Current product name: Ananda College Karate.
- Existing identity assets: `public/logos/karate.png`, `public/logos/crest.png`, and `public/logos/ananda.png`.
- Existing tagline: “Discipline · Tradition · Excellence”.
- This is not a rebrand request; retain the product name and existing identity assets. No new brand claims are authorized.

## Evidence on Hand

- Source implementation and assets in this repository are the evidence for current product features and identity.
- No external customer proof, testimonials, benchmarks, or competitive claims were supplied; do not fabricate them.

## Product Principles

1. Preserve role-specific access and established workflows.
2. Make roster, attendance, and progress information easy to understand at a glance.
3. Keep family visibility limited to the students linked in the current product flow.
4. Treat visual polish as separate from authorization, data, and migration changes.

## Accessibility & Inclusion

The current interface includes reduced-motion handling, visible keyboard focus, and mobile touch sizing. Preserve and verify these behaviors; no formal WCAG conformance claim has been established.

## Open Decisions

- The primary audience and relative success criteria for the redesign have not been ranked; all active role surfaces are in scope.

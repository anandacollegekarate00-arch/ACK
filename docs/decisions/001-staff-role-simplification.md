# Decision 001 — Staff Role Simplification and Administration

- **Date**: 2026-12-06
- **Council**: Simulated Product Council and simulated Feature Council; repository templates were unavailable
- **Status**: Approved for planning, with implementation gates
- **Owner**: ACK product owner (not yet named)

> [!IMPORTANT]
> This approves the plan, not implementation or production migration. Do not mark the implementation work build-ready until the role transition matrix, recovery owner, audit retention, and live Supabase baseline have been confirmed. Supabase was disconnected during planning, so deployed policies and records have not been verified.

## Question

Should ACK replace the legacy `admin` and `super_admin` staff role names with Coach, Vice Captain, and Captain, and make staff administration easier to understand while retaining comprehensive day-to-day administration?

## Context

The requested outcomes are clearer staff titles and a simpler administration experience. The approved role mapping is:

| Existing role   | New role      | Notes                                    |
| --------------- | ------------- | ---------------------------------------- |
| `super_admin`   | Captain       | Highest displayed rank                   |
| `admin`         | Coach         | Legacy admin and existing Coach converge |
| `coach`         | Coach         | Remains Coach                            |
| `captain`       | Vice Captain  | Existing captain is renamed              |
| `senior_player` | Senior Player | Unchanged                                |
| `parent`        | Parent        | Unchanged                                |

Captain and Coach are equal in rank; both outrank Vice Captain, followed by Senior Player and User. The three staff roles have the same Admin Panel and day-to-day administration access, including account suspension/deletion, password resets, parent/student-link management, activity history, and role management.

All three staff roles may promote another account to Senior Player, Coach, Vice Captain, or Captain. A Coach may demote a Captain, and a Captain may demote another Captain. A user may not change their own role. The user explicitly chose **not** to protect the last Captain from demotion, suspension, or deletion.

> [!NOTE]
> “User” is not a role in the checked-in profile role constraint. Parent is not included among the approved role-assignment targets. These terms must not be converted into new stored roles by inference.

Checked-in source review found that role behavior is split across application checks, multiple panel files, TypeScript types, Supabase migrations, and a separate legacy migration set. The active app imports `adminPanelThemed.tsx`; other panel variants remain in the repository. The checked-in initial schema constrains profiles to Coach, Captain, and Parent, with a later migration adding Senior Player. Older database-migration files add Admin and Super Admin. The current role type is under-specified.

The checked-in profile self-update policy allows a user to update their own profile row without visibly restricting the role column. The legacy password-reset function uses the shared temporary password `000000`. Account deletion and activity-log foreign-key definitions also need reconciliation. These are observations about checked-in source, not proof of deployed Supabase behavior.

## Council Evaluation

The repository did not contain `.claude/councils/` templates, `docs/PRODUCT.md`, or roadmap phase definitions. The following are structured simulated evaluations, not official council-member votes.

### Simulated Product Council — 0 Approve / 4 Concern / 2 Block

| Perspective              | Vote    | Summary                                                                                                                                           |
| ------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product Strategist       | Concern | Validate whether role-name confusion or fragmented admin tasks are the primary user problem; measure value separately from authorization changes. |
| Lean Delivery Lead       | Block   | This crosses UI, stored roles, RPCs, RLS, and migration behavior; it is not a safe UI-only experiment.                                            |
| Design Lead              | Concern | Explain that rank and operational capabilities are different; use clear role descriptions and accessible destructive-action confirmations.        |
| Business Operations Lead | Concern | Infrastructure cost is low, but loss of staff access requires an out-of-band recovery path.                                                       |
| Principal Engineer       | Block   | Current schema, application checks, and legacy migrations disagree; a single role/capability policy and safe migration are prerequisites.         |
| Frontend Specialist      | Concern | Multiple panel variants and role gates could diverge; use one canonical interface and shared role rules.                                          |

### Simulated Feature Council — 0 Approve / 2 Concern / 2 Block

| Perspective         | Vote    | Summary                                                                                                                                                   |
| ------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Principal Engineer  | Block   | Canonicalize stored roles and server-side staff checks; deny direct self-role updates; inspect actual migration history before choosing a rollout.        |
| Frontend Specialist | Concern | Align the active panel, role labels, profile display, history, and staff gates; do not rely on hidden controls for security.                              |
| Backend Specialist  | Block   | Fail closed in RPCs, secure direct profile writes, reconcile deletion with audit logs, remove last-Captain guards, and replace the shared password reset. |
| QA Lead             | Concern | Add migration, authorization, RLS/RPC, audit, UI, deletion, password reset, and recovery-path tests.                                                      |

The user directed the workflow to proceed despite the concerns and Block votes. The votes remain part of the record; implementation is gated on the decisions and verification described below.

## Decision

Proceed with planning the role and administration changes under these constraints:

1. Use one canonical role vocabulary and one server-authoritative role/capability policy across the UI, RPCs, and RLS.
2. Map existing roles exactly as shown above. `admin` and `coach` converge on Coach; preserve per-account evidence of the original value because this mapping cannot be reversed from the new role alone.
3. Coach, Vice Captain, and Captain receive the same Admin Panel sections and day-to-day administration capabilities.
4. Enforce the user's explicit rules at the server/database boundary: no self-role changes, and no protection of the last Captain from authorized demotion, suspension, or deletion.
5. Record as unresolved before implementation: Vice Captain demotion authority over Captain; demotion targets beyond the confirmed Captain peer case; whether Parent is a role-change destination; self-suspension/self-deletion; whether “User” should ever be a stored role; audit retention duration; and who owns out-of-band recovery.
6. Until those transition rules are approved, deny unspecified role transitions rather than infer permission. Do not introduce a `user` role or assign Parent through the new role-change flow without explicit approval.
7. Use a controlled compatibility/expand-contract migration, not a client-only feature flag. A flag cannot make inconsistent server-side authorization safe.
8. Do not apply a database migration until the actual deployed schema, role values, policies, functions, and migration ledger are inspected and reconciled. Unknown role values must stop preflight; never silently coerce them.
9. Provide a separately authorized, out-of-band recovery procedure for loss of all staff access. It must not reserve or protect a Captain and must not expose a service-role credential to the client.

### Role and authorization model

| Capability                                                                | Coach |                        Vice Captain | Captain | Parent / Senior Player |
| ------------------------------------------------------------------------- | ----: | ----------------------------------: | ------: | ---------------------: |
| Full day-to-day Admin Panel                                               |   Yes |                                 Yes |     Yes |                     No |
| Promote another account to Senior Player, Coach, Vice Captain, or Captain |   Yes |                                 Yes |     Yes |                     No |
| Change own role                                                           |    No |                                  No |      No |                     No |
| Demote a Captain                                                          |   Yes | **Unresolved; deny until approved** |     Yes |                     No |
| Last-Captain protection                                                   |  None |                                None |    None |                    N/A |

This table records only confirmed permissions. Other demotion targets, role destinations, and self-account actions require an explicit policy decision before implementation.

### Architecture overview

```mermaid
flowchart LR
  UI[Canonical Admin Panel and shared role labels] --> RPC[Authenticated role-management RPCs]
  UI --> RLS[Postgres RLS and profile write restrictions]
  RPC --> POLICY[Canonical role and transition policy]
  RLS --> POLICY
  POLICY --> PROFILES[Profiles and staff capabilities]
  RPC --> AUDIT[Durable activity audit]
  MIG[Preflighted role migration] --> PROFILES
  RECOVERY[Owner-controlled out-of-band recovery] -. separate from app roles .-> PROFILES
```

## Lean Scope

### MVP

- Normalize role values, role labels, and staff gates across the active app path and server/database authorization.
- Give Coach, Vice Captain, and Captain the same approved day-to-day Admin Panel access.
- Support the approved role assignments and peer demotions; deny unspecified transitions until their policy is approved.
- Enforce self-role-change denial against UI, RPC, and direct profile-update paths.
- Permit last-Captain demotion, suspension, and deletion by authorized staff; do not retain a hidden guard.
- Migrate existing roles using a preflighted, per-account mapping and reconciliation evidence.
- Preserve meaningful audit attribution across role changes and account deletion; set an approved retention period before launch.
- Replace the fixed shared temporary password with a secure one-time recovery flow and document its expiry, single-use, and session-invalidation behavior.
- Add an owner-controlled recovery runbook that does not restore last-Captain protection.

### Deferred

- Broader redesign of unrelated dashboard or parent-dashboard work.
- Cleanup of unused Admin Panel variants unless reference analysis shows they remain reachable or are required for role consistency.
- Any new generic `User` stored role, Parent assignment through role management, or additional rank-based demotion permissions.
- Role-based feature flags. The authorization model must be consistent in the database before the interface changes are exposed.

### Feature flag

No client feature flag. Use a staged, compatibility-aware database/application rollout with preflight checks and a controlled migration window.

### Proposed success metrics

1. **Authorization correctness:** 100% of agreed allow/deny cases pass at the UI, RPC, and direct database boundary, including self-role attempts and the explicit no-last-Captain-protection cases.
2. **Migration integrity:** every recognized pre-migration account maps to the approved role; per-account reconciliation matches the captured baseline; unknown-role count is zero before apply, or preflight stops without changes.
3. **Usability:** in a short staff usability test, at least 90% of participants correctly identify the target role and complete assigned administration tasks without assistance. Establish the participant count and task set before the test.

## Implementation Plan

Effort estimates use XS=1, S=2, M=3, L=5, and XL=8 business days. These are effort estimates, not committed calendar dates. Project milestone/phase placement is undecidable because no roadmap or phase definitions were present.

| Order | Work item                                                                                                                                                                                                                                  | Size | Effort | Dependencies                                         | Phase       |
| ----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- | -----: | ---------------------------------------------------- | ----------- |
|     0 | Confirm role transition matrix, Parent/User destination policy, self-suspension/deletion behavior, audit retention, break-glass owner; inspect and baseline deployed Supabase schema, migration ledger, policies, functions, and role rows | M    | 3 days | None; Supabase access required for live inspection   | Undecidable |
|     1 | Implement canonical server role policy; secure role-management RPCs; close direct profile role writes; align staff RLS and remove last-Captain guards                                                                                      | XL   | 8 days | 0                                                    | Undecidable |
|     2 | Build preflighted role migration, per-account old/new evidence, duplicate/unknown-role checks, post-migration reconciliation, and forward-recovery procedure                                                                               | XL   | 8 days | 0; coordinate with 1                                 | Undecidable |
|     3 | Align TypeScript roles, profile labels, active Admin Panel gate/actions, and other reachable staff gates; preserve parent/senior-player behavior                                                                                           | L    | 5 days | 0 and 1                                              | Undecidable |
|     4 | Implement secure admin-initiated password recovery; define short expiry, single use, delivery, and session revocation; remove shared `000000` reset behavior                                                                               | M    | 3 days | 0; verify configured Supabase Auth recovery delivery | Undecidable |
|     5 | Add migration, RLS/RPC, role matrix, direct-write, disabled-user, deletion/audit, password recovery, UI, and break-glass tests                                                                                                             | XL   | 8 days | 1–4; test scaffolding can start earlier              | Undecidable |
|     6 | Stage rollout, verify account-level mappings and staff access, rehearse owner-controlled recovery, monitor and document rollback/forward-fix criteria                                                                                      | M    | 3 days | 2 and 5; live Supabase access required               | Undecidable |

**Total estimated effort: 38 business days.** The schedule cannot be placed in a project milestone until roadmap phases, project-board access, current schedule, and deployment dependencies are known.

### Acceptance criteria

- The approved mapping is applied without altering Parent or Senior Player roles; unknown stored roles stop migration preflight.
- Coach, Vice Captain, and Captain receive equal day-to-day panel access; the UI explains that displayed rank does not imply different day-to-day capabilities.
- Every role change validates the actor from trusted authenticated context and the actor's current stored role; caller-supplied actor identity is ignored.
- A user cannot change their own role through any UI, RPC, REST/PostgREST update, or other write path.
- Confirmed role assignments work. Unspecified transition cases fail closed until the matrix is approved.
- Authorized staff can demote, suspend, or delete the last Captain; neither UI nor database code prevents it.
- Parent and Senior Player permissions remain unchanged; unauthorized and disabled users cannot invoke staff operations.
- Audit records preserve action-time actor and target identity/role as policy permits, remain readable after account deletion, and follow an approved retention window.
- Password recovery does not reuse a shared password; token expiry, one-time use, delivery, and session invalidation are verified.
- Database integration tests use a schema and migration path shown equivalent to the inspected deployed baseline; passing tests against a clean but stale schema are insufficient.
- The separate recovery runbook is owner-authorized and rehearsed without adding a last-Captain guard.

## Risks and Controls

| Risk                                                               | Control                                                                                   |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| Inconsistent stored-role checks grant or deny access incorrectly   | One canonical role policy; align UI, RPC, and RLS; automated capability matrix            |
| User self-escalates via direct profile update                      | Restrict direct role-column writes; test REST/PostgREST and RPC bypass paths              |
| `admin` and `coach` mapping loses historical distinction           | Capture per-account migration evidence before changing values; no blind reverse mapping   |
| No live Supabase verification                                      | Keep migration/apply gated until the deployed ledger and data are inspected               |
| All staff accounts lose access because last Captain is unprotected | Owner-controlled out-of-band recovery; no service key in client; rehearsed runbook        |
| Account deletion breaks or erases audit attribution                | Reconcile FK/nullability; keep action-time identity snapshots and define retention        |
| Reset passwords are reused or leaked                               | Replace fixed shared password with single-use, expiring recovery and session invalidation |
| Role titles imply different permissions                            | Explain the hierarchy/capability distinction in the UI and test comprehension             |

## Timeline and Follow-up

The work is estimated at 38 business days, with no calendar dates assigned. Sequence the work by dependencies in the table; UI and test scaffolding can proceed alongside backend work after the policy decisions and baseline inspection. Production rollout cannot begin before Supabase access is restored and the deployed state is verified.

After launch, review migration reconciliation, authorization failures, recovery-path usage, password-reset completion, and staff usability. Revisit the role model if the three staff titles need different operational permissions rather than equal Admin Panel access.

## Action Items

- [ ] Product owner confirms unspecified role transitions, Parent/User assignment, self-suspension/self-deletion, audit retention, and break-glass ownership.
- [ ] Database owner reconnects Supabase and supplies a verified schema/migration/data baseline before any migration is applied.
- [ ] Backend owner implements the canonical authorization policy, direct-write restrictions, secure RPCs, audit behavior, and no-last-Captain-protection rule.
- [ ] Frontend owner aligns the active Admin Panel, types, labels, and staff gates with the approved transition matrix.
- [ ] QA owner builds and runs the role migration, RLS/RPC, UI, audit, recovery, and negative-permission test matrix against the verified baseline.
- [ ] Release owner rehearses migration recovery and the separate break-glass runbook before production rollout.

## References

- `src/App.tsx`
- `src/features/adminPanelThemed.tsx` (active Admin Panel import)
- `src/features/adminPanel.tsx`, `src/features/adminPanelPremium.tsx`, `src/features/adminPanelResponsive.tsx`
- `src/hooks/useClubData.ts`
- `src/types.ts`
- `supabase/migrations/0001_initial_schema.sql`
- `supabase/migrations/0009_user_permissions.sql`
- `supabase/migrations/0010_add_senior_player_role.sql`
- `supabase/migrations/0011_admin_delete_user.sql`
- `supabase/migrations/0012_admin_reset_staff_password.sql`
- `database-migrations/003-admin-panel-system.sql`
- `database-migrations/012-fix-change-user-role-function.sql`

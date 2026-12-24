import { describe, expect, it } from 'vitest';
import { canDownloadStudentCard, isAdminRole, isReadOnlyForPermission, isStaffRole, isSuperAdminRole } from '../permissions';

describe('role helpers', () => {
  it('recognizes staff roles consistently', () => {
    expect(isStaffRole('coach')).toBe(true);
    expect(isStaffRole('captain')).toBe(true);
    expect(isStaffRole('admin')).toBe(true);
    expect(isStaffRole('super_admin')).toBe(true);
    expect(isStaffRole('senior_player')).toBe(false);
    expect(isStaffRole('parent')).toBe(false);
    expect(isStaffRole(null)).toBe(false);
  });

  it('distinguishes admin and super_admin roles', () => {
    expect(isAdminRole('admin')).toBe(true);
    expect(isAdminRole('super_admin')).toBe(true);
    expect(isAdminRole('coach')).toBe(false);
    expect(isAdminRole('captain')).toBe(false);
    expect(isSuperAdminRole('super_admin')).toBe(true);
    expect(isSuperAdminRole('admin')).toBe(false);
  });
});

describe('student access boundary', () => {
  it('fails closed when the profile is unavailable', () => {
    expect(isReadOnlyForPermission(null, null, 'can_manage_students')).toBe(true);
  });

  it.each(['coach', 'captain', 'admin', 'super_admin'])('%s retains existing staff access', (role) => {
    expect(isReadOnlyForPermission({ role }, null, 'can_manage_students')).toBe(false);
    expect(isReadOnlyForPermission({ role }, null, 'can_promote_belts')).toBe(false);
    expect(isReadOnlyForPermission({ role }, null, 'can_register_tournaments')).toBe(false);
  });

  it('requires the matching permission for senior-player actions', () => {
    expect(isReadOnlyForPermission({ role: 'senior_player' }, null, 'can_manage_students')).toBe(true);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_manage_students: false }, 'can_manage_students')).toBe(true);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_manage_students: true }, 'can_manage_students')).toBe(false);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_mark_attendance: true }, 'can_manage_students')).toBe(true);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_promote_belts: true }, 'can_promote_belts')).toBe(false);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_manage_students: true }, 'can_promote_belts')).toBe(true);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_register_tournaments: true }, 'can_register_tournaments')).toBe(false);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_add_achievements: true }, 'can_register_tournaments')).toBe(true);
  });

  it('keeps other roles read-only', () => {
    expect(isReadOnlyForPermission({ role: 'parent' }, { can_manage_students: true }, 'can_manage_students')).toBe(true);
  });
});

describe('student card download access', () => {
  it('keeps card downloads disabled until the feature flag is enabled', () => {
    expect(canDownloadStudentCard({ featureEnabled: false, readOnly: false })).toBe(false);
    expect(canDownloadStudentCard({ featureEnabled: false, readOnly: true, isLinkedParentChild: true })).toBe(false);
  });

  it('allows read-only downloads only for a linked parent child', () => {
    expect(canDownloadStudentCard({ featureEnabled: true, readOnly: true })).toBe(false);
    expect(canDownloadStudentCard({ featureEnabled: true, readOnly: true, isLinkedParentChild: true })).toBe(true);
  });

  it('preserves existing staff card access when enabled', () => {
    expect(canDownloadStudentCard({ featureEnabled: true, readOnly: false })).toBe(true);
  });
});

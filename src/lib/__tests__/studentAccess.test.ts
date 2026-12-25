import { describe, expect, it } from 'vitest';
import {
  canDownloadStudentCard,
  isAdminRole,
  isCaptainRole,
  isReadOnlyForPermission,
  isStaffRole,
  isSuperAdminRole,
  roleRank,
} from '../permissions';

describe('role hierarchy helpers', () => {
  it('orders roles as captain > coach = vice_captain > senior_player > parent', () => {
    expect(roleRank('captain')).toBeGreaterThan(roleRank('coach'));
    expect(roleRank('coach')).toBe(roleRank('vice_captain'));
    expect(roleRank('vice_captain')).toBeGreaterThan(roleRank('senior_player'));
    expect(roleRank('senior_player')).toBeGreaterThan(roleRank('parent'));
  });

  it('recognizes staff roles including vice_captain and legacy admin aliases', () => {
    expect(isStaffRole('captain')).toBe(true);
    expect(isStaffRole('coach')).toBe(true);
    expect(isStaffRole('vice_captain')).toBe(true);
    expect(isStaffRole('admin')).toBe(true);
    expect(isStaffRole('super_admin')).toBe(true);
    expect(isStaffRole('senior_player')).toBe(false);
    expect(isStaffRole('parent')).toBe(false);
    expect(isStaffRole(null)).toBe(false);
  });

  it('treats captain (and legacy admin/super_admin) as top control-panel role', () => {
    expect(isCaptainRole('captain')).toBe(true);
    expect(isAdminRole('captain')).toBe(true);
    expect(isSuperAdminRole('captain')).toBe(true);
    expect(isAdminRole('admin')).toBe(true);
    expect(isAdminRole('super_admin')).toBe(true);
    expect(isAdminRole('coach')).toBe(false);
    expect(isAdminRole('vice_captain')).toBe(false);
    expect(isAdminRole('senior_player')).toBe(false);
    expect(isAdminRole('parent')).toBe(false);
  });

  it('grants full write access to staff roles', () => {
    for (const role of ['captain', 'coach', 'vice_captain', 'admin', 'super_admin']) {
      expect(isReadOnlyForPermission({ role }, null, 'can_manage_students')).toBe(false);
      expect(isReadOnlyForPermission({ role }, null, 'can_mark_attendance')).toBe(false);
    }
  });

  it('restricts senior_player strictly to enabled permissions', () => {
    expect(isReadOnlyForPermission({ role: 'senior_player' }, null, 'can_manage_students')).toBe(true);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_manage_students: false }, 'can_manage_students')).toBe(true);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_manage_students: true }, 'can_manage_students')).toBe(false);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_mark_attendance: true }, 'can_manage_students')).toBe(true);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_promote_belts: true }, 'can_promote_belts')).toBe(false);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_manage_students: true }, 'can_promote_belts')).toBe(true);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_register_tournaments: true }, 'can_register_tournaments')).toBe(false);
    expect(isReadOnlyForPermission({ role: 'senior_player' }, { can_add_achievements: true }, 'can_register_tournaments')).toBe(true);
  });

  it('keeps student card download permission rules intact', () => {
    expect(canDownloadStudentCard({ featureEnabled: true, readOnly: false })).toBe(true);
    expect(canDownloadStudentCard({ featureEnabled: true, readOnly: true, isLinkedParentChild: true })).toBe(true);
    expect(canDownloadStudentCard({ featureEnabled: true, readOnly: true, isLinkedParentChild: false })).toBe(false);
    expect(canDownloadStudentCard({ featureEnabled: false, readOnly: false, isLinkedParentChild: true })).toBe(false);
  });
});

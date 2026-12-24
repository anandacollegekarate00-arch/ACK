type PermissionProfile = { role?: string } | null | undefined;
type UserPermission = Record<string, boolean | null | undefined> | null | undefined;

const STAFF_ROLES = new Set(['coach', 'captain', 'admin', 'super_admin']);
const ADMIN_ROLES = new Set(['admin', 'super_admin']);

export function isStaffRole(role: string | null | undefined): boolean {
  return STAFF_ROLES.has(role ?? '');
}

export function isAdminRole(role: string | null | undefined): boolean {
  return ADMIN_ROLES.has(role ?? '');
}

export function isSuperAdminRole(role: string | null | undefined): boolean {
  return role === 'super_admin';
}

export function isReadOnlyForPermission(profile: PermissionProfile, permissions: UserPermission, permission: string): boolean {
  if (!profile) return true;
  if (isStaffRole(profile.role)) return false;
  if (profile.role === 'senior_player') return !permissions?.[permission];
  return true;
}

export function canDownloadStudentCard({
  featureEnabled,
  readOnly,
  isLinkedParentChild = false,
}: {
  featureEnabled: boolean;
  readOnly: boolean;
  isLinkedParentChild?: boolean;
}): boolean {
  return featureEnabled && (!readOnly || isLinkedParentChild);
}

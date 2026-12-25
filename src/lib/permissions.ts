type PermissionProfile = { role?: string } | null | undefined;
type UserPermission = Record<string, boolean | null | undefined> | null | undefined;

// Role hierarchy: captain > coach = vice_captain > senior_player > parent
// Legacy 'admin' / 'super_admin' values are treated as 'captain' for backward compatibility.
const STAFF_ROLES = new Set(['captain', 'coach', 'vice_captain', 'admin', 'super_admin']);
const CAPTAIN_ROLES = new Set(['captain', 'admin', 'super_admin']);

export const ROLE_RANK: Record<string, number> = {
  captain: 4,
  super_admin: 4,
  admin: 4,
  coach: 3,
  vice_captain: 3,
  senior_player: 2,
  parent: 1,
};

export function roleRank(role: string | null | undefined): number {
  return ROLE_RANK[role ?? ''] ?? 0;
}

export function isStaffRole(role: string | null | undefined): boolean {
  return STAFF_ROLES.has(role ?? '');
}

export function isCaptainRole(role: string | null | undefined): boolean {
  return CAPTAIN_ROLES.has(role ?? '');
}

export function isAdminRole(role: string | null | undefined): boolean {
  return isCaptainRole(role);
}

export function isSuperAdminRole(role: string | null | undefined): boolean {
  return isCaptainRole(role);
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

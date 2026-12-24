import React from 'react';
import { Activity, CheckCircle, ChevronLeft, ClipboardCheck, Key, Link, RefreshCw, Search, Shield, Users, XCircle } from '../icons';
import { ConfirmDialog } from '../components/ui';
import { useToast } from '../components/Toast';
import { ViewActiveLinkingCodesModal } from './linkingCodes';
import { fieldLabelFor } from '../lib/changeRequests';
import { displayName } from '../lib/identity';
import { isAdminRole, isSuperAdminRole } from '../lib/permissions';
import { DANGER, ROYAL, SUCCESS, WARNING } from '../lib/theme';
import {
  AdminActivityLog,
  AdminUserRow,
  AppUser,
  LinkingCodeRow,
  ParentChangeRequest,
  ParentStudentLink,
  Profile,
  Student,
} from '../types';

interface UserFilters {
  role?: string;
  disabled?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
}

interface ActivityFilters {
  action?: string;
  userId?: string;
  limit?: number;
  offset?: number;
}

interface AdminPanelProps {
  onClose: () => void;
  currentUser: AppUser | null | undefined;
  profiles: Profile[];
  parentLinks: ParentStudentLink[];
  students: Student[];
  getAllUsers: (filters?: UserFilters) => Promise<AdminUserRow[]>;
  promoteToAdmin: (userId: string, role: 'admin' | 'super_admin') => Promise<{ success?: boolean; error?: string; message?: string }>;
  revokeAdmin: (userId: string, newRole?: string) => Promise<{ success?: boolean; error?: string; message?: string }>;
  toggleAccountStatus: (userId: string, disable: boolean) => Promise<{ success?: boolean; error?: string; message?: string }>;
  changeUserRole: (userId: string, newRole: string) => Promise<{ success?: boolean; error?: string; message?: string }>;
  getActivityHistory: (filters?: ActivityFilters) => Promise<AdminActivityLog[]>;
  revokeLinkingCode: (codeId: string) => Promise<boolean>;
  manualLinkParentStudent: (parentId: string, studentId: string) => Promise<boolean>;
  removeParentStudentLink: (parentId: string, studentId: string) => Promise<boolean>;
  getActiveLinkingCodes: (studentId: string) => Promise<LinkingCodeRow[]>;
  getAllChangeRequests: (status?: string | null) => Promise<ParentChangeRequest[]>;
  approveChangeRequest: (requestId: string, reviewerNotes?: string) => Promise<{ success?: boolean; message?: string }>;
  rejectChangeRequest: (requestId: string, reviewerNotes?: string) => Promise<{ success?: boolean; message?: string }>;
}

type Section = 'users' | 'parents' | 'requests' | 'admins' | 'activity';

const ROLE_OPTIONS = [
  { value: 'coach', label: 'Coach' },
  { value: 'captain', label: 'Captain' },
  { value: 'senior_player', label: 'Senior Player' },
  { value: 'parent', label: 'Parent' },
] as const;

function roleDisplay(role: string): string {
  switch (role) {
    case 'super_admin':
      return 'Super Admin';
    case 'admin':
      return 'Admin';
    case 'coach':
      return 'Coach';
    case 'captain':
      return 'Captain';
    case 'senior_player':
      return 'Senior Player';
    case 'parent':
      return 'Parent';
    default:
      return role || 'No Role';
  }
}

function actionBadgeStyle(action: string): { bg: string; color: string } {
  if (
    action.includes('created') ||
    action.includes('linked') ||
    action.includes('promoted') ||
    action.includes('enabled') ||
    action.includes('approved')
  ) {
    return { bg: `${SUCCESS}18`, color: SUCCESS };
  }
  if (
    action.includes('disabled') ||
    action.includes('revoked') ||
    action.includes('demoted') ||
    action.includes('unlinked') ||
    action.includes('rejected') ||
    action.includes('deleted')
  ) {
    return { bg: `${DANGER}18`, color: DANGER };
  }
  if (action.includes('changed') || action.includes('modified') || action.includes('reset')) {
    return { bg: `${WARNING}18`, color: WARNING };
  }
  return { bg: 'var(--ack-card)', color: 'var(--ack-muted)' };
}

function formatActionType(action: string): string {
  return action
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function AdminPanelView(props: AdminPanelProps) {
  const {
    onClose,
    currentUser,
    profiles,
    parentLinks,
    students,
    getAllUsers,
    promoteToAdmin,
    revokeAdmin,
    toggleAccountStatus,
    changeUserRole,
    getActivityHistory,
    revokeLinkingCode,
    manualLinkParentStudent,
    removeParentStudentLink,
    getActiveLinkingCodes,
    getAllChangeRequests,
    approveChangeRequest,
    rejectChangeRequest,
  } = props;

  const { showToast, ToastComponent } = useToast();
  const [activeSection, setActiveSection] = React.useState<Section>('parents');
  const [users, setUsers] = React.useState<AdminUserRow[]>([]);
  const [allUsersForPromote, setAllUsersForPromote] = React.useState<AdminUserRow[]>([]);
  const [activityLogs, setActivityLogs] = React.useState<AdminActivityLog[]>([]);
  const [changeRequests, setChangeRequests] = React.useState<ParentChangeRequest[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [sectionError, setSectionError] = React.useState('');
  const [searchTerm, setSearchTerm] = React.useState('');
  const [roleFilter, setRoleFilter] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'active' | 'disabled'>('all');
  const [actionFilter, setActionFilter] = React.useState('');
  const [requestStatusFilter, setRequestStatusFilter] = React.useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  const currentProfile = profiles.find((p) => p.id === currentUser?.id);
  const isAdmin = isAdminRole(currentProfile?.role);
  const isSuperAdmin = isSuperAdminRole(currentProfile?.role);

  const loadUsers = React.useCallback(async () => {
    setLoading(true);
    setSectionError('');
    try {
      const filters: UserFilters = { search: searchTerm || undefined, limit: 200 };
      if (roleFilter) filters.role = roleFilter;
      if (statusFilter !== 'all') filters.disabled = statusFilter === 'disabled';
      const data = await getAllUsers(filters);
      setUsers(data.filter((u) => !isAdminRole(u.role)));
    } catch (error) {
      setSectionError(error instanceof Error ? error.message : 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [getAllUsers, roleFilter, searchTerm, statusFilter]);

  const loadParents = React.useCallback(async () => {
    setLoading(true);
    setSectionError('');
    try {
      const data = await getAllUsers({ role: 'parent', search: searchTerm || undefined, limit: 200 });
      setUsers(data);
    } catch (error) {
      setSectionError(error instanceof Error ? error.message : 'Failed to load parents.');
    } finally {
      setLoading(false);
    }
  }, [getAllUsers, searchTerm]);

  const loadAdmins = React.useCallback(async () => {
    setLoading(true);
    setSectionError('');
    try {
      const data = await getAllUsers({ limit: 200 });
      setAllUsersForPromote(data);
      setUsers(data.filter((u) => isAdminRole(u.role)));
    } catch (error) {
      setSectionError(error instanceof Error ? error.message : 'Failed to load admin accounts.');
    } finally {
      setLoading(false);
    }
  }, [getAllUsers]);

  const loadActivity = React.useCallback(async () => {
    setLoading(true);
    setSectionError('');
    try {
      const data = await getActivityHistory({ action: actionFilter || undefined, limit: 100 });
      setActivityLogs(data);
    } catch (error) {
      setSectionError(error instanceof Error ? error.message : 'Failed to load activity history.');
    } finally {
      setLoading(false);
    }
  }, [actionFilter, getActivityHistory]);

  const loadChangeRequests = React.useCallback(async () => {
    setLoading(true);
    setSectionError('');
    try {
      const data = await getAllChangeRequests(requestStatusFilter === 'all' ? null : requestStatusFilter);
      setChangeRequests(data);
    } catch (error) {
      setSectionError(error instanceof Error ? error.message : 'Change requests are unavailable. Ensure migration 0023 is applied.');
    } finally {
      setLoading(false);
    }
  }, [getAllChangeRequests, requestStatusFilter]);

  React.useEffect(() => {
    if (!isAdmin) return;
    if (activeSection === 'parents') loadParents();
    else if (activeSection === 'users') loadUsers();
    else if (activeSection === 'admins' && isSuperAdmin) loadAdmins();
    else if (activeSection === 'activity') loadActivity();
    else if (activeSection === 'requests') loadChangeRequests();
  }, [activeSection, isAdmin, isSuperAdmin, loadActivity, loadAdmins, loadChangeRequests, loadParents, loadUsers]);

  if (!isAdmin) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6" style={{ background: 'var(--ack-bg)' }}>
        <div
          className="max-w-md w-full text-center p-8 rounded-2xl"
          style={{
            background: 'var(--ack-card)',
            border: '1px solid var(--ack-glass-border)',
          }}
        >
          <div
            className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center"
            style={{ background: 'var(--ack-surface-2)' }}
          >
            <Shield size={28} style={{ color: 'var(--ack-heading)' }} />
          </div>
          <h2 className="text-xl font-semibold mb-2" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
            Access Denied
          </h2>
          <p className="text-sm mb-6" style={{ color: 'var(--ack-muted)' }}>
            You don&apos;t have permission to access the admin panel.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all"
            style={{ background: 'var(--ack-primary, #245477)' }}
          >
            Return to Profile
          </button>
        </div>
      </div>
    );
  }

  const tabs: { key: Section; label: string; icon: typeof Users }[] = [
    { key: 'parents', label: 'Parents', icon: Link },
    { key: 'users', label: 'Users', icon: Users },
    { key: 'requests', label: 'Requests', icon: ClipboardCheck },
    ...(isSuperAdmin ? [{ key: 'admins' as const, label: 'Admins', icon: Shield }] : []),
    { key: 'activity', label: 'Activity', icon: Activity },
  ];

  return (
    <div className="min-h-dvh" style={{ background: 'var(--ack-bg)' }}>
      {ToastComponent}
      <div className="ios-screen-in max-w-7xl mx-auto p-4 sm:p-6 pb-24 sm:pb-8">
        {/* Header */}
        <div
          className="rounded-2xl p-4 sm:p-6 mb-4"
          style={{
            background: 'var(--ack-card)',
            border: '1px solid var(--ack-glass-border)',
          }}
        >
          <div className="flex items-center gap-4 flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-2 px-4 py-2 rounded-xl transition-all text-sm font-medium"
              style={{
                background: 'var(--ack-surface-2)',
                color: 'var(--ack-text)',
              }}
            >
              <ChevronLeft size={18} />
              <span className="hidden sm:inline">Back</span>
            </button>

            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
                Admin Panel
              </h1>
              <p className="text-xs sm:text-sm hidden sm:block" style={{ color: 'var(--ack-muted)' }}>
                Manage accounts, parent links, update requests, and activity logs
              </p>
            </div>

            <div
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold uppercase tracking-wide text-white"
              style={{ background: isSuperAdmin ? '#B45309' : 'var(--ack-primary)' }}
            >
              {isSuperAdmin ? 'Super Admin' : 'Admin'}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          className="rounded-2xl p-2 mb-4 overflow-x-auto"
          style={{
            background: 'var(--ack-card)',
            border: '1px solid var(--ack-glass-border)',
          }}
        >
          <div className="flex gap-1.5 min-w-max sm:min-w-0">
            {tabs.map(({ key, label, icon: Icon }) => {
              const isActive = activeSection === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveSection(key)}
                  className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl transition-all font-medium text-sm flex-1 whitespace-nowrap"
                  style={{
                    background: isActive ? 'var(--ack-surface-2)' : 'transparent',
                    color: isActive ? 'var(--ack-heading)' : 'var(--ack-muted)',
                  }}
                >
                  <Icon size={16} />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Area */}
        <div
          className="rounded-2xl p-4 sm:p-6 min-h-[55vh]"
          style={{
            background: 'var(--ack-card)',
            border: '1px solid var(--ack-glass-border)',
          }}
        >
          {sectionError && (
            <div
              role="alert"
              className="mb-4 px-4 py-3 rounded-xl text-sm flex items-center justify-between gap-3"
              style={{ background: `${DANGER}12`, color: DANGER, border: `1px solid ${DANGER}30` }}
            >
              <span>{sectionError}</span>
              <button type="button" onClick={() => setSectionError('')} className="text-xs font-semibold underline shrink-0">
                Dismiss
              </button>
            </div>
          )}

          {activeSection === 'users' && (
            <UserAccountsSection
              users={users}
              loading={loading}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              roleFilter={roleFilter}
              setRoleFilter={setRoleFilter}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              onChangeRole={changeUserRole}
              onToggleStatus={toggleAccountStatus}
              onPromoteToAdmin={isSuperAdmin ? promoteToAdmin : undefined}
              onReload={loadUsers}
              showToast={showToast}
            />
          )}

          {activeSection === 'parents' && (
            <ParentManagementSection
              users={users}
              loading={loading}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              parentLinks={parentLinks}
              students={students}
              manualLinkParentStudent={manualLinkParentStudent}
              removeParentStudentLink={removeParentStudentLink}
              getActiveLinkingCodes={getActiveLinkingCodes}
              revokeLinkingCode={revokeLinkingCode}
              onReload={loadParents}
              showToast={showToast}
            />
          )}

          {activeSection === 'requests' && (
            <ChangeRequestsSection
              requests={changeRequests}
              loading={loading}
              statusFilter={requestStatusFilter}
              setStatusFilter={setRequestStatusFilter}
              onApprove={approveChangeRequest}
              onReject={rejectChangeRequest}
              onReload={loadChangeRequests}
              showToast={showToast}
            />
          )}

          {activeSection === 'admins' && isSuperAdmin && (
            <AdminManagementSection
              admins={users}
              candidates={allUsersForPromote.filter((u) => !isAdminRole(u.role) && !u.disabled_at)}
              loading={loading}
              currentUserId={currentUser?.id}
              onPromoteToAdmin={promoteToAdmin}
              onRevokeAdmin={revokeAdmin}
              onToggleStatus={toggleAccountStatus}
              onReload={loadAdmins}
              showToast={showToast}
            />
          )}

          {activeSection === 'activity' && (
            <ActivityHistorySection
              logs={activityLogs}
              loading={loading}
              actionFilter={actionFilter}
              setActionFilter={setActionFilter}
              onReload={loadActivity}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── User Accounts Section ───────────────────────────────────────────────────

interface UserAccountsSectionProps {
  users: AdminUserRow[];
  loading: boolean;
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  roleFilter: string;
  setRoleFilter: (v: string) => void;
  statusFilter: 'all' | 'active' | 'disabled';
  setStatusFilter: (v: 'all' | 'active' | 'disabled') => void;
  onChangeRole: AdminPanelProps['changeUserRole'];
  onToggleStatus: AdminPanelProps['toggleAccountStatus'];
  onPromoteToAdmin?: AdminPanelProps['promoteToAdmin'];
  onReload: () => Promise<void>;
  showToast: (msg: string, variant?: 'success' | 'error' | 'info') => void;
}

function UserAccountsSection({
  users,
  loading,
  searchTerm,
  setSearchTerm,
  roleFilter,
  setRoleFilter,
  statusFilter,
  setStatusFilter,
  onChangeRole,
  onToggleStatus,
  onPromoteToAdmin,
  onReload,
  showToast,
}: UserAccountsSectionProps) {
  const [selectedUser, setSelectedUser] = React.useState<AdminUserRow | null>(null);
  const [newRole, setNewRole] = React.useState('');
  const [actionLoading, setActionLoading] = React.useState(false);
  const [statusTarget, setStatusTarget] = React.useState<{ user: AdminUserRow; disable: boolean } | null>(null);

  const handleChangeRole = async () => {
    if (!selectedUser || !newRole) return;
    setActionLoading(true);
    try {
      const res = await onChangeRole(selectedUser.user_id, newRole);
      if (res?.success === false) {
        showToast(res.error || 'Failed to change role', 'error');
        return;
      }
      showToast(res?.message || `Role changed to ${roleDisplay(newRole)}`);
      setSelectedUser(null);
      setNewRole('');
      await onReload();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to change role', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!statusTarget) return;
    const { user, disable } = statusTarget;
    const action = disable ? 'disable' : 'enable';
    try {
      const res = await onToggleStatus(user.user_id, disable);
      if (res?.success === false) {
        showToast(res.error || `Failed to ${action} account`, 'error');
        return;
      }
      showToast(res?.message || `Account ${action}d`);
      await onReload();
    } catch (error) {
      showToast(error instanceof Error ? error.message : `Failed to ${action} account`, 'error');
    } finally {
      setStatusTarget(null);
    }
  };

  return (
    <div>
      <h2 className="text-lg sm:text-xl font-semibold mb-4" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
        User Accounts
      </h2>

      <div className="space-y-4 mb-6">
        <div className="rounded-xl p-1" style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)' }}>
          <div className="relative">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--ack-muted)' }} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search users by name or email..."
              className="w-full pl-12 pr-4 py-3 rounded-lg bg-transparent text-sm outline-none"
              style={{ color: 'var(--ack-text)' }}
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label className="block text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--ack-muted)' }}>
              Role
            </label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={{
                background: 'var(--ack-surface-2)',
                border: '1px solid var(--ack-border)',
                color: 'var(--ack-text)',
              }}
            >
              <option value="">All Roles</option>
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1">
            <label className="block text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--ack-muted)' }}>
              Status
            </label>
            <div
              className="flex gap-2 p-1 rounded-xl"
              style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)' }}
            >
              {(['all', 'active', 'disabled'] as const).map((status) => {
                const isActive = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className="flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all capitalize"
                    style={{
                      background: isActive ? 'var(--ack-card)' : 'transparent',
                      color: isActive ? 'var(--ack-heading)' : 'var(--ack-muted)',
                      border: isActive ? '1px solid var(--ack-border)' : '1px solid transparent',
                    }}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          Loading users…
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          No users found
        </div>
      ) : (
        <div className="space-y-3">
          {users.map((user) => {
            const isDisabled = !!user.disabled_at;
            return (
              <div
                key={user.user_id}
                className="rounded-xl p-4 sm:p-5"
                style={{
                  background: 'var(--ack-surface-2)',
                  border: '1px solid var(--ack-border)',
                  opacity: isDisabled ? 0.72 : 1,
                }}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-3 mb-3">
                      <div
                        className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 font-semibold text-base text-white"
                        style={{ background: 'var(--ack-primary)' }}
                      >
                        {user.full_name ? user.full_name.charAt(0).toUpperCase() : '?'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-base" style={{ color: 'var(--ack-heading)' }}>
                          {user.full_name || 'Unknown User'}
                        </h3>
                        <p className="text-sm break-all" style={{ color: 'var(--ack-muted)' }}>
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold uppercase tracking-wide"
                        style={{ background: 'var(--ack-card)', color: ROYAL, border: '1px solid var(--ack-border)' }}
                      >
                        {roleDisplay(user.role)}
                      </span>
                      <span
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold uppercase tracking-wide"
                        style={isDisabled ? { background: `${DANGER}18`, color: DANGER } : { background: `${SUCCESS}18`, color: SUCCESS }}
                      >
                        {isDisabled ? 'Disabled' : 'Active'}
                      </span>
                      {user.last_sign_in_at && (
                        <span
                          className="px-2.5 py-1 rounded-lg text-xs"
                          style={{ background: 'var(--ack-card)', color: 'var(--ack-muted)', border: '1px solid var(--ack-border)' }}
                        >
                          Last active: {new Date(user.last_sign_in_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 sm:shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUser(user);
                        setNewRole(user.role || '');
                      }}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold"
                      style={{ background: 'var(--ack-card)', color: 'var(--ack-text)', border: '1px solid var(--ack-border)' }}
                    >
                      Change Role
                    </button>
                    {onPromoteToAdmin && !isDisabled && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await onPromoteToAdmin(user.user_id, 'admin');
                            if (res?.success === false) {
                              showToast(res.error || 'Failed to promote user', 'error');
                              return;
                            }
                            showToast(res?.message || `${user.full_name} promoted to Admin`);
                            await onReload();
                          } catch (error) {
                            showToast(error instanceof Error ? error.message : 'Failed to promote user', 'error');
                          }
                        }}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold"
                        style={{ background: `${ROYAL}14`, color: ROYAL }}
                      >
                        Make Admin
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setStatusTarget({ user, disable: !isDisabled })}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold"
                      style={isDisabled ? { background: `${SUCCESS}18`, color: SUCCESS } : { background: `${DANGER}18`, color: DANGER }}
                    >
                      {isDisabled ? 'Enable' : 'Disable'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedUser && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4 z-50"
          style={{ background: 'rgba(0, 0, 0, 0.35)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedUser(null);
              setNewRole('');
            }
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl p-6 shadow-2xl"
            style={{ background: 'var(--ack-card)', border: '1px solid var(--ack-glass-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold mb-1" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
              Change User Role
            </h3>
            <p className="text-sm mb-5" style={{ color: 'var(--ack-muted)' }}>
              Change role for <strong style={{ color: 'var(--ack-heading)' }}>{selectedUser.full_name}</strong>
            </p>
            <div className="grid grid-cols-2 gap-2.5 mb-6">
              {ROLE_OPTIONS.map((opt) => {
                const isSelected = newRole === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setNewRole(opt.value)}
                    className="px-4 py-3 rounded-xl text-sm font-semibold transition-all text-center"
                    style={{
                      background: isSelected ? 'var(--ack-primary)' : 'var(--ack-surface-2)',
                      color: isSelected ? '#fff' : 'var(--ack-text)',
                      border: `1px solid ${isSelected ? 'var(--ack-primary)' : 'var(--ack-border)'}`,
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedUser(null);
                  setNewRole('');
                }}
                disabled={actionLoading}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold"
                style={{ background: 'var(--ack-surface-2)', color: 'var(--ack-text)', border: '1px solid var(--ack-border)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleChangeRole}
                disabled={!newRole || newRole === selectedUser.role || actionLoading}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: 'var(--ack-primary)' }}
              >
                {actionLoading ? 'Saving…' : 'Change Role'}
              </button>
            </div>
          </div>
        </div>
      )}

      {statusTarget && (
        <ConfirmDialog
          title={statusTarget.disable ? 'Disable account?' : 'Enable account?'}
          message={
            statusTarget.disable
              ? `Disable ${statusTarget.user.full_name}'s account? They will lose staff/app access until re-enabled.`
              : `Re-enable ${statusTarget.user.full_name}'s account?`
          }
          confirmLabel={statusTarget.disable ? 'Disable' : 'Enable'}
          onCancel={() => setStatusTarget(null)}
          onConfirm={handleConfirmToggleStatus}
        />
      )}
    </div>
  );
}

// ─── Parent Management Section ───────────────────────────────────────────────

interface ParentManagementSectionProps {
  users: AdminUserRow[];
  loading: boolean;
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  parentLinks: ParentStudentLink[];
  students: Student[];
  manualLinkParentStudent: AdminPanelProps['manualLinkParentStudent'];
  removeParentStudentLink: AdminPanelProps['removeParentStudentLink'];
  getActiveLinkingCodes: AdminPanelProps['getActiveLinkingCodes'];
  revokeLinkingCode: AdminPanelProps['revokeLinkingCode'];
  onReload: () => Promise<void>;
  showToast: (msg: string, variant?: 'success' | 'error' | 'info') => void;
}

function ParentManagementSection({
  users,
  loading,
  searchTerm,
  setSearchTerm,
  parentLinks,
  students,
  manualLinkParentStudent,
  removeParentStudentLink,
  getActiveLinkingCodes,
  revokeLinkingCode,
  onReload,
  showToast,
}: ParentManagementSectionProps) {
  const [linkingParent, setLinkingParent] = React.useState<AdminUserRow | null>(null);
  const [selectedStudentId, setSelectedStudentId] = React.useState('');
  const [studentSearchTerm, setStudentSearchTerm] = React.useState('');
  const [unlinkTarget, setUnlinkTarget] = React.useState<{ parent: AdminUserRow; student: Student } | null>(null);
  const [codesStudent, setCodesStudent] = React.useState<Student | null>(null);

  const getLinkedStudents = (parentId: string) =>
    parentLinks
      .filter((link) => link.parent_id === parentId)
      .map((link) => students.find((s) => s.id === link.student_id))
      .filter((s): s is Student => Boolean(s));

  const filteredStudents = React.useMemo(() => {
    if (!linkingParent) return [];
    const q = studentSearchTerm.toLowerCase();
    return students
      .filter((s) => !s.left_at)
      .filter((student) => displayName(student).toLowerCase().includes(q) || (student.admission_id ?? '').toLowerCase().includes(q))
      .map((student) => ({
        student,
        label: displayName(student),
        alreadyLinked: parentLinks.some((link) => link.parent_id === linkingParent.user_id && link.student_id === student.id),
      }))
      .sort((a, b) => {
        if (a.alreadyLinked !== b.alreadyLinked) return a.alreadyLinked ? 1 : -1;
        return a.label.localeCompare(b.label);
      });
  }, [linkingParent, parentLinks, studentSearchTerm, students]);

  const handleLinkStudent = async () => {
    if (!linkingParent || !selectedStudentId) return;
    try {
      const success = await manualLinkParentStudent(linkingParent.user_id, selectedStudentId);
      if (success) {
        showToast('Parent and student linked successfully');
        setLinkingParent(null);
        setSelectedStudentId('');
        setStudentSearchTerm('');
        await onReload();
      } else {
        showToast('They are already linked.', 'info');
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to link parent and student', 'error');
    }
  };

  const handleConfirmUnlink = async () => {
    if (!unlinkTarget) return;
    try {
      await removeParentStudentLink(unlinkTarget.parent.user_id, unlinkTarget.student.id);
      showToast('Link removed successfully');
      await onReload();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to remove link', 'error');
    } finally {
      setUnlinkTarget(null);
    }
  };

  return (
    <div>
      <h2 className="text-lg sm:text-xl font-semibold mb-4" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
        Parent Management
      </h2>

      <div className="rounded-xl p-1 mb-6" style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)' }}>
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--ack-muted)' }} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search parents by name or email..."
            className="w-full pl-12 pr-4 py-3 rounded-lg bg-transparent text-sm outline-none"
            style={{ color: 'var(--ack-text)' }}
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          Loading parents…
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          No parents found
        </div>
      ) : (
        <div className="space-y-4">
          {users.map((parent) => {
            const linkedStudents = getLinkedStudents(parent.user_id);
            return (
              <div
                key={parent.user_id}
                className="rounded-xl p-4 sm:p-5"
                style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)' }}
              >
                <div className="flex items-start justify-between gap-4 mb-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-base" style={{ color: 'var(--ack-heading)' }}>
                      {parent.full_name}
                    </h3>
                    <p className="text-sm break-all" style={{ color: 'var(--ack-muted)' }}>
                      {parent.email}
                    </p>
                  </div>
                  {parent.disabled_at && (
                    <span
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold uppercase tracking-wide"
                      style={{ background: `${DANGER}18`, color: DANGER }}
                    >
                      Disabled
                    </span>
                  )}
                </div>

                <div className="pt-3 mt-3" style={{ borderTop: '1px solid var(--ack-border)' }}>
                  <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--ack-muted)' }}>
                      Linked Students ({linkedStudents.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setLinkingParent(parent);
                        setSelectedStudentId('');
                        setStudentSearchTerm('');
                      }}
                      className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-white"
                      style={{ background: 'var(--ack-primary)' }}
                    >
                      <Link size={14} /> Link Student
                    </button>
                  </div>

                  {linkedStudents.length === 0 ? (
                    <p className="text-sm italic py-2" style={{ color: 'var(--ack-muted)' }}>
                      No students linked yet
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {linkedStudents.map((student) => (
                        <div
                          key={student.id}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium"
                          style={{ background: 'var(--ack-card)', border: '1px solid var(--ack-border)', color: 'var(--ack-text)' }}
                        >
                          <span>{displayName(student)}</span>
                          <button
                            type="button"
                            onClick={() => setCodesStudent(student)}
                            className="p-0.5 hover:opacity-70 transition-opacity"
                            style={{ color: ROYAL }}
                            title="View active linking codes"
                            aria-label={`View linking codes for ${displayName(student)}`}
                          >
                            <Key size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setUnlinkTarget({ parent, student })}
                            className="p-0.5 hover:opacity-70 transition-opacity"
                            style={{ color: DANGER }}
                            title="Unlink student"
                            aria-label={`Remove link between ${parent.full_name} and ${displayName(student)}`}
                          >
                            <XCircle size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {linkingParent && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4 z-50"
          style={{ background: 'rgba(0, 0, 0, 0.35)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLinkingParent(null);
          }}
        >
          <div
            className="w-full max-w-lg rounded-2xl p-6 shadow-2xl max-h-[85vh] flex flex-col"
            style={{ background: 'var(--ack-card)', border: '1px solid var(--ack-glass-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold mb-1" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
              Link Student to Parent
            </h3>
            <p className="text-sm mb-4" style={{ color: 'var(--ack-muted)' }}>
              Select a student to link with <strong style={{ color: 'var(--ack-heading)' }}>{linkingParent.full_name}</strong>
            </p>

            <div className="rounded-xl p-1 mb-4" style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)' }}>
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--ack-muted)' }} />
                <input
                  type="text"
                  value={studentSearchTerm}
                  onChange={(e) => setStudentSearchTerm(e.target.value)}
                  placeholder="Search students by name or admission ID..."
                  className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-transparent text-sm outline-none"
                  style={{ color: 'var(--ack-text)' }}
                />
              </div>
            </div>

            <div
              className="overflow-y-auto rounded-xl p-2 mb-5 space-y-2 flex-1"
              style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)', maxHeight: '300px' }}
            >
              {filteredStudents.length === 0 ? (
                <p className="text-sm text-center py-8" style={{ color: 'var(--ack-muted)' }}>
                  No students match your search.
                </p>
              ) : (
                filteredStudents.map(({ student, label, alreadyLinked }) => {
                  const isSelected = selectedStudentId === student.id;
                  return (
                    <button
                      key={student.id}
                      type="button"
                      disabled={alreadyLinked}
                      onClick={() => setSelectedStudentId(student.id)}
                      className="w-full px-4 py-2.5 rounded-xl text-sm font-medium text-left flex items-center justify-between gap-2 disabled:opacity-50"
                      style={{
                        background: isSelected ? 'var(--ack-primary)' : 'var(--ack-card)',
                        color: isSelected ? '#fff' : 'var(--ack-text)',
                        border: `1px solid ${isSelected ? 'var(--ack-primary)' : 'var(--ack-border)'}`,
                      }}
                    >
                      <span className="truncate">{label}</span>
                      <span className="text-xs shrink-0 opacity-75">{alreadyLinked ? 'Linked' : student.admission_id}</span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setLinkingParent(null)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold"
                style={{ background: 'var(--ack-surface-2)', color: 'var(--ack-text)', border: '1px solid var(--ack-border)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedStudentId}
                onClick={handleLinkStudent}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: 'var(--ack-primary)' }}
              >
                Link Student
              </button>
            </div>
          </div>
        </div>
      )}

      {unlinkTarget && (
        <ConfirmDialog
          title="Remove student link?"
          message={`Remove the link between ${unlinkTarget.parent.full_name} and ${displayName(unlinkTarget.student)}?`}
          confirmLabel="Remove Link"
          onCancel={() => setUnlinkTarget(null)}
          onConfirm={handleConfirmUnlink}
        />
      )}

      {codesStudent && (
        <ViewActiveLinkingCodesModal
          student={codesStudent}
          onClose={() => setCodesStudent(null)}
          onRevoke={revokeLinkingCode}
          onGetCodes={getActiveLinkingCodes}
        />
      )}
    </div>
  );
}

// ─── Parent Change Requests Review Section ──────────────────────────────────

interface ChangeRequestsSectionProps {
  requests: ParentChangeRequest[];
  loading: boolean;
  statusFilter: 'all' | 'pending' | 'approved' | 'rejected';
  setStatusFilter: (v: 'all' | 'pending' | 'approved' | 'rejected') => void;
  onApprove: AdminPanelProps['approveChangeRequest'];
  onReject: AdminPanelProps['rejectChangeRequest'];
  onReload: () => Promise<void>;
  showToast: (msg: string, variant?: 'success' | 'error' | 'info') => void;
}

function ChangeRequestsSection({
  requests,
  loading,
  statusFilter,
  setStatusFilter,
  onApprove,
  onReject,
  onReload,
  showToast,
}: ChangeRequestsSectionProps) {
  const [notesById, setNotesById] = React.useState<Record<string, string>>({});
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const act = async (id: string, kind: 'approve' | 'reject') => {
    setBusyId(id);
    try {
      const note = notesById[id]?.trim() || undefined;
      if (kind === 'approve') {
        await onApprove(id, note);
        showToast('Change request approved and applied');
      } else {
        await onReject(id, note);
        showToast('Change request rejected', 'info');
      }
      await onReload();
    } catch (error) {
      showToast(error instanceof Error ? error.message : `Could not ${kind} request`, 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <h2 className="text-lg sm:text-xl font-semibold" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
          Parent Change Requests
        </h2>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ChangeRequestsSectionProps['statusFilter'])}
            className="px-3 py-2 rounded-xl text-xs font-semibold outline-none"
            style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)', color: 'var(--ack-text)' }}
          >
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All Statuses</option>
          </select>
          <button
            type="button"
            onClick={onReload}
            className="p-2 rounded-xl"
            style={{ background: 'var(--ack-surface-2)', color: 'var(--ack-text)', border: '1px solid var(--ack-border)' }}
            aria-label="Refresh change requests"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          Loading change requests…
        </div>
      ) : requests.length === 0 ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          No {statusFilter === 'all' ? '' : statusFilter} change requests found
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => {
            const isPending = req.status === 'pending';
            const badge =
              req.status === 'approved'
                ? { bg: `${SUCCESS}18`, color: SUCCESS }
                : req.status === 'rejected'
                  ? { bg: `${DANGER}18`, color: DANGER }
                  : { bg: `${WARNING}18`, color: WARNING };
            return (
              <div
                key={req.id}
                className="rounded-xl p-4"
                style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)' }}
              >
                <div className="flex items-start justify-between gap-3 flex-wrap mb-2">
                  <div>
                    <p className="font-semibold text-sm" style={{ color: 'var(--ack-heading)' }}>
                      {req.student_name} · {fieldLabelFor(req.field_name)}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--ack-muted)' }}>
                      Requested by {req.parent_name || 'Parent'} on {new Date(req.submitted_at).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold uppercase tracking-wide"
                    style={{ background: badge.bg, color: badge.color }}
                  >
                    {req.status}
                  </span>
                </div>

                <div
                  className="text-xs rounded-lg p-3 mb-3"
                  style={{ background: 'var(--ack-card)', border: '1px solid var(--ack-border)' }}
                >
                  <span style={{ color: 'var(--ack-muted)' }}>{req.old_value || '— empty —'}</span>
                  <span className="mx-2 font-bold" style={{ color: 'var(--ack-muted)' }}>
                    →
                  </span>
                  <span className="font-semibold" style={{ color: 'var(--ack-heading)' }}>
                    {req.new_value}
                  </span>
                </div>

                {isPending ? (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={notesById[req.id] ?? ''}
                      onChange={(e) => setNotesById((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      placeholder="Optional reviewer note..."
                      className="flex-1 px-3 py-2 rounded-xl text-xs outline-none"
                      style={{ background: 'var(--ack-card)', border: '1px solid var(--ack-border)', color: 'var(--ack-text)' }}
                    />
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => act(req.id, 'approve')}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-1 disabled:opacity-50"
                      style={{ background: SUCCESS }}
                    >
                      <CheckCircle size={13} /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => act(req.id, 'reject')}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-50"
                      style={{ background: `${DANGER}18`, color: DANGER }}
                    >
                      <XCircle size={13} /> Reject
                    </button>
                  </div>
                ) : (
                  (req.reviewed_by_name || req.reviewer_notes) && (
                    <p className="text-xs" style={{ color: 'var(--ack-muted)' }}>
                      Reviewed{req.reviewed_by_name ? ` by ${req.reviewed_by_name}` : ''}
                      {req.reviewer_notes ? ` · ${req.reviewer_notes}` : ''}
                    </p>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Admin Management Section (super_admin only) ────────────────────────────

interface AdminManagementSectionProps {
  admins: AdminUserRow[];
  candidates: AdminUserRow[];
  loading: boolean;
  currentUserId?: string;
  onPromoteToAdmin: AdminPanelProps['promoteToAdmin'];
  onRevokeAdmin: AdminPanelProps['revokeAdmin'];
  onToggleStatus: AdminPanelProps['toggleAccountStatus'];
  onReload: () => Promise<void>;
  showToast: (msg: string, variant?: 'success' | 'error' | 'info') => void;
}

function AdminManagementSection({
  admins,
  candidates,
  loading,
  currentUserId,
  onPromoteToAdmin,
  onRevokeAdmin,
  onToggleStatus,
  onReload,
  showToast,
}: AdminManagementSectionProps) {
  const [promoteId, setPromoteId] = React.useState('');
  const [promoteRole, setPromoteRole] = React.useState<'admin' | 'super_admin'>('admin');
  const [demoteTarget, setDemoteTarget] = React.useState<AdminUserRow | null>(null);
  const [demoteRole, setDemoteRole] = React.useState('coach');
  const [busy, setBusy] = React.useState(false);

  const handlePromote = async () => {
    if (!promoteId) return;
    setBusy(true);
    try {
      const res = await onPromoteToAdmin(promoteId, promoteRole);
      if (res?.success === false) {
        showToast(res.error || 'Failed to promote user', 'error');
        return;
      }
      showToast(res?.message || `Promoted user to ${roleDisplay(promoteRole)}`);
      setPromoteId('');
      await onReload();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to promote user', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDemote = async () => {
    if (!demoteTarget) return;
    setBusy(true);
    try {
      const res = await onRevokeAdmin(demoteTarget.user_id, demoteRole);
      if (res?.success === false) {
        showToast(res.error || 'Failed to demote admin', 'error');
        return;
      }
      showToast(res?.message || `Demoted ${demoteTarget.full_name} to ${roleDisplay(demoteRole)}`);
      await onReload();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to demote admin', 'error');
    } finally {
      setBusy(false);
      setDemoteTarget(null);
    }
  };

  return (
    <div>
      <h2 className="text-lg sm:text-xl font-semibold mb-4" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
        Admin Management
      </h2>

      <div className="rounded-xl p-4 mb-5" style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)' }}>
        <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--ack-muted)' }}>
          Promote Account to Admin
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={promoteId}
            onChange={(e) => setPromoteId(e.target.value)}
            className="flex-1 px-3 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: 'var(--ack-card)', border: '1px solid var(--ack-border)', color: 'var(--ack-text)' }}
          >
            <option value="">Select active account…</option>
            {candidates.map((u) => (
              <option key={u.user_id} value={u.user_id}>
                {u.full_name || u.email} ({roleDisplay(u.role)})
              </option>
            ))}
          </select>
          <select
            value={promoteRole}
            onChange={(e) => setPromoteRole(e.target.value as 'admin' | 'super_admin')}
            className="px-3 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: 'var(--ack-card)', border: '1px solid var(--ack-border)', color: 'var(--ack-text)' }}
          >
            <option value="admin">Admin</option>
            <option value="super_admin">Super Admin</option>
          </select>
          <button
            type="button"
            disabled={!promoteId || busy}
            onClick={handlePromote}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
            style={{ background: 'var(--ack-primary)' }}
          >
            Promote
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          Loading admins…
        </div>
      ) : admins.length === 0 ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          No admin accounts found
        </div>
      ) : (
        <div className="space-y-3">
          {admins.map((admin) => {
            const isSelf = admin.user_id === currentUserId;
            const superAdmin = isSuperAdminRole(admin.role);
            const isDisabled = !!admin.disabled_at;
            return (
              <div
                key={admin.user_id}
                className="rounded-xl p-4 sm:p-5"
                style={{
                  background: 'var(--ack-surface-2)',
                  border: `1px solid ${superAdmin ? '#D97706' : 'var(--ack-border)'}`,
                }}
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="font-semibold text-base flex items-center gap-2" style={{ color: 'var(--ack-heading)' }}>
                      {admin.full_name || 'Unknown'}
                      {isSelf && (
                        <span className="text-xs font-medium" style={{ color: ROYAL }}>
                          (You)
                        </span>
                      )}
                    </h3>
                    <p className="text-sm break-all" style={{ color: 'var(--ack-muted)' }}>
                      {admin.email}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <span
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold uppercase tracking-wide text-white"
                      style={{ background: superAdmin ? '#B45309' : ROYAL }}
                    >
                      {superAdmin ? 'Super Admin' : 'Admin'}
                    </span>
                    {isDisabled && (
                      <span
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold uppercase tracking-wide"
                        style={{ background: `${DANGER}18`, color: DANGER }}
                      >
                        Disabled
                      </span>
                    )}
                  </div>
                </div>

                {isSelf ? (
                  <p className="text-xs italic mt-3" style={{ color: 'var(--ack-muted)' }}>
                    You cannot demote or disable your own account.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2 mt-4 pt-3" style={{ borderTop: '1px solid var(--ack-border)' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setDemoteRole('coach');
                        setDemoteTarget(admin);
                      }}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold"
                      style={{ background: `${DANGER}18`, color: DANGER }}
                    >
                      Revoke Admin
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await onToggleStatus(admin.user_id, !isDisabled);
                          if (res?.success === false) {
                            showToast(res.error || 'Failed to update account status', 'error');
                            return;
                          }
                          showToast(res?.message || `Account ${isDisabled ? 'enabled' : 'disabled'}`);
                          await onReload();
                        } catch (error) {
                          showToast(error instanceof Error ? error.message : 'Failed to update account status', 'error');
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold"
                      style={isDisabled ? { background: `${SUCCESS}18`, color: SUCCESS } : { background: `${WARNING}18`, color: WARNING }}
                    >
                      {isDisabled ? 'Enable Account' : 'Disable Account'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {demoteTarget && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4 z-50"
          style={{ background: 'rgba(0, 0, 0, 0.35)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setDemoteTarget(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl p-6 shadow-2xl"
            style={{ background: 'var(--ack-card)', border: '1px solid var(--ack-glass-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold mb-1" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
              Revoke Admin Privileges
            </h3>
            <p className="text-sm mb-4" style={{ color: 'var(--ack-muted)' }}>
              Choose the new role for <strong style={{ color: 'var(--ack-heading)' }}>{demoteTarget.full_name}</strong>
            </p>
            <select
              value={demoteRole}
              onChange={(e) => setDemoteRole(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl text-sm outline-none mb-5"
              style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)', color: 'var(--ack-text)' }}
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDemoteTarget(null)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold"
                style={{ background: 'var(--ack-surface-2)', color: 'var(--ack-text)', border: '1px solid var(--ack-border)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDemote}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: DANGER }}
              >
                {busy ? 'Revoking…' : 'Revoke Admin'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Activity History Section ────────────────────────────────────────────────

interface ActivityHistorySectionProps {
  logs: AdminActivityLog[];
  loading: boolean;
  actionFilter: string;
  setActionFilter: (v: string) => void;
  onReload: () => Promise<void>;
}

const ACTION_FILTER_OPTIONS = [
  'user_created',
  'user_disabled',
  'user_enabled',
  'user_deleted',
  'role_changed',
  'admin_promoted',
  'admin_demoted',
  'parent_linked',
  'parent_unlinked',
  'linking_code_generated',
  'linking_code_revoked',
  'password_reset',
  'permissions_modified',
];

function ActivityHistorySection({ logs, loading, actionFilter, setActionFilter, onReload }: ActivityHistorySectionProps) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <h2 className="text-lg sm:text-xl font-semibold" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
          Activity History
        </h2>
        <div className="flex items-center gap-2">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-semibold outline-none"
            style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)', color: 'var(--ack-text)' }}
          >
            <option value="">All Actions</option>
            {ACTION_FILTER_OPTIONS.map((act) => (
              <option key={act} value={act}>
                {formatActionType(act)}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onReload}
            className="p-2 rounded-xl"
            style={{ background: 'var(--ack-surface-2)', color: 'var(--ack-text)', border: '1px solid var(--ack-border)' }}
            aria-label="Refresh activity history"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          Loading activity…
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          No activity found
        </div>
      ) : (
        <div className="space-y-2.5">
          {logs.map((log) => {
            const style = actionBadgeStyle(log.action_type);
            return (
              <div
                key={log.id}
                className="rounded-xl p-4"
                style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)' }}
              >
                <div className="flex items-start justify-between gap-3 flex-wrap mb-1.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold" style={{ color: 'var(--ack-heading)' }}>
                      {log.description || formatActionType(log.action_type)}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--ack-muted)' }}>
                      By {log.performed_by_name || 'Unknown'}
                      {log.target_user_name ? ` → ${log.target_user_name}` : ''}
                    </p>
                  </div>
                  <span className="text-xs shrink-0" style={{ color: 'var(--ack-muted)' }}>
                    {new Date(log.performed_at).toLocaleString()}
                  </span>
                </div>
                <span
                  className="inline-block px-2.5 py-0.5 rounded-lg text-[10px] font-semibold uppercase tracking-wide"
                  style={{ background: style.bg, color: style.color }}
                >
                  {formatActionType(log.action_type)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

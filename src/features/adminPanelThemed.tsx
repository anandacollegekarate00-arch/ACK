import React from 'react';
import { Activity, CheckCircle, ClipboardCheck, Key, Link, RefreshCw, Search, Shield, Users, X, XCircle } from '../icons';
import { Avatar, Card, ConfirmDialog, inputCls, Modal } from '../components/ui';
import { useToast } from '../components/Toast';
import { ViewActiveLinkingCodesModal } from './linkingCodes';
import { fieldLabelFor } from '../lib/changeRequests';
import { getErrorMessage } from '../lib/errors';
import { displayName } from '../lib/identity';
import { isAdminRole, isSuperAdminRole } from '../lib/permissions';
import { DANGER, GOLD, NAVY, ROYAL, SUCCESS, WARNING } from '../lib/theme';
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

type AdminTab = 'people' | 'requests' | 'activity';
type PeopleFilter = 'all' | 'parent' | 'staff' | 'admin' | 'disabled';

const ROLE_OPTIONS = [
  { value: 'parent', label: 'Parent' },
  { value: 'senior_player', label: 'Senior Player' },
  { value: 'captain', label: 'Captain' },
  { value: 'coach', label: 'Coach' },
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

function roleBadgeStyle(role: string): { bg: string; color: string } {
  if (role === 'super_admin') return { bg: `${GOLD}22`, color: '#9A6F04' };
  if (role === 'admin') return { bg: `${NAVY}18`, color: NAVY };
  if (role === 'coach' || role === 'captain') return { bg: `${ROYAL}1A`, color: ROYAL };
  if (role === 'senior_player') return { bg: `${SUCCESS}18`, color: '#15803D' };
  return { bg: 'var(--ack-surface-2)', color: 'var(--ack-muted)' };
}

function actionBadgeStyle(action: string): { bg: string; color: string } {
  if (
    action.includes('created') ||
    action.includes('linked') ||
    action.includes('promoted') ||
    action.includes('enabled') ||
    action.includes('approved')
  ) {
    return { bg: `${SUCCESS}18`, color: '#15803D' };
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
    return { bg: `${WARNING}18`, color: '#B45309' };
  }
  return { bg: 'var(--ack-surface-2)', color: 'var(--ack-muted)' };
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
  const [tab, setTab] = React.useState<AdminTab>('people');
  const [allUsers, setAllUsers] = React.useState<AdminUserRow[]>([]);
  const [requests, setRequests] = React.useState<ParentChangeRequest[]>([]);
  const [pendingCount, setPendingCount] = React.useState(0);
  const [logs, setLogs] = React.useState<AdminActivityLog[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');

  // Per-tab isolated filter state
  const [peopleQuery, setPeopleQuery] = React.useState('');
  const [peopleFilter, setPeopleFilter] = React.useState<PeopleFilter>('all');
  const [requestStatus, setRequestStatus] = React.useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [actionFilter, setActionFilter] = React.useState('');

  // Active manage modal
  const [managedUserId, setManagedUserId] = React.useState<string | null>(null);

  const currentProfile = profiles.find((p) => p.id === currentUser?.id);
  const isAdmin = isAdminRole(currentProfile?.role);
  const isSuperAdmin = isSuperAdminRole(currentProfile?.role);

  const loadUsers = React.useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await getAllUsers({ limit: 250 });
      setAllUsers(data);
    } catch (e) {
      setErrorMsg(getErrorMessage(e, 'Failed to load users.'));
    } finally {
      setLoading(false);
    }
  }, [getAllUsers]);

  const loadRequests = React.useCallback(
    async (statusOverride?: 'pending' | 'approved' | 'rejected' | 'all') => {
      const activeStatus = statusOverride ?? requestStatus;
      setLoading(true);
      setErrorMsg('');
      try {
        const data = await getAllChangeRequests(activeStatus === 'all' ? null : activeStatus);
        setRequests(data);
        if (activeStatus === 'pending') {
          setPendingCount(data.length);
        } else {
          setPendingCount(data.filter((r) => r.status === 'pending').length);
        }
      } catch (e) {
        setErrorMsg(getErrorMessage(e, 'Change requests are unavailable. Ensure migration 0023 is applied.'));
      } finally {
        setLoading(false);
      }
    },
    [getAllChangeRequests, requestStatus]
  );

  const refreshPendingBadge = React.useCallback(async () => {
    try {
      const pending = await getAllChangeRequests('pending');
      setPendingCount(pending.length);
    } catch {
      // Non-blocking badge fetch
    }
  }, [getAllChangeRequests]);

  const loadActivity = React.useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await getActivityHistory({ action: actionFilter || undefined, limit: 100 });
      setLogs(data);
    } catch (e) {
      setErrorMsg(getErrorMessage(e, 'Failed to load activity history.'));
    } finally {
      setLoading(false);
    }
  }, [actionFilter, getActivityHistory]);

  React.useEffect(() => {
    if (!isAdmin) return;
    loadUsers();
    refreshPendingBadge();
  }, [isAdmin, loadUsers, refreshPendingBadge]);

  React.useEffect(() => {
    if (!isAdmin) return;
    if (tab === 'requests') loadRequests();
    else if (tab === 'activity') loadActivity();
  }, [isAdmin, tab, loadRequests, loadActivity]);

  const linksByParent = React.useMemo(() => {
    const map = new Map<string, string[]>();
    parentLinks.forEach((l) => {
      const list = map.get(l.parent_id);
      if (list) list.push(l.student_id);
      else map.set(l.parent_id, [l.student_id]);
    });
    return map;
  }, [parentLinks]);

  const filteredUsers = React.useMemo(() => {
    const q = peopleQuery.trim().toLowerCase();
    return allUsers.filter((u) => {
      if (!isSuperAdmin && isAdminRole(u.role)) return false;
      if (peopleFilter === 'parent' && u.role !== 'parent') return false;
      if (peopleFilter === 'staff' && !['coach', 'captain', 'senior_player'].includes(u.role)) return false;
      if (peopleFilter === 'admin' && !isAdminRole(u.role)) return false;
      if (peopleFilter === 'disabled' && !u.disabled_at) return false;
      if (!q) return true;
      return (u.full_name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q);
    });
  }, [allUsers, isSuperAdmin, peopleFilter, peopleQuery]);

  const managedUser = React.useMemo(() => allUsers.find((u) => u.user_id === managedUserId) || null, [allUsers, managedUserId]);

  const parentCount = React.useMemo(() => allUsers.filter((u) => u.role === 'parent').length, [allUsers]);
  const visibleTotal = React.useMemo(
    () => (isSuperAdmin ? allUsers.length : allUsers.filter((u) => !isAdminRole(u.role)).length),
    [allUsers, isSuperAdmin]
  );

  if (!isAdmin) {
    return (
      <div className="p-6 max-w-md mx-auto text-center">
        <Card className="p-8">
          <div
            className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center"
            style={{ background: 'var(--ack-surface-2)' }}
          >
            <Shield size={26} color={ROYAL} />
          </div>
          <h2 className="text-lg font-bold mb-2" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
            Access Denied
          </h2>
          <p className="text-sm text-[var(--ack-muted)] mb-5">You don&apos;t have permission to access the admin panel.</p>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl text-sm font-semibold text-white"
            style={{ background: ROYAL }}
          >
            Return to Profile
          </button>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-2xl lg:max-w-5xl mx-auto pb-24 sm:pb-8">
      {ToastComponent}

      {/* Compact Summary Strip */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <p className="text-xs text-[var(--ack-muted)]">Manage users, parent links, change requests, and audit history</p>
        <span
          className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide text-white shrink-0"
          style={{ background: isSuperAdmin ? GOLD : ROYAL, color: isSuperAdmin ? NAVY : '#fff' }}
        >
          {isSuperAdmin ? 'Super Admin' : 'Admin'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5 mb-4">
        <button
          type="button"
          onClick={() => {
            setTab('people');
            setPeopleFilter('all');
          }}
          className="rounded-2xl p-3 text-left border border-[var(--ack-border)] bg-[var(--ack-card)] hover:border-[#245477]/40 transition"
        >
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--ack-muted)]">Users</p>
          <p
            className="text-xl font-extrabold tabular-nums mt-0.5"
            style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}
          >
            {visibleTotal}
          </p>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('people');
            setPeopleFilter('parent');
          }}
          className="rounded-2xl p-3 text-left border border-[var(--ack-border)] bg-[var(--ack-card)] hover:border-[#245477]/40 transition"
        >
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--ack-muted)]">Parents</p>
          <p className="text-xl font-extrabold tabular-nums mt-0.5" style={{ color: ROYAL, fontFamily: 'Poppins, sans-serif' }}>
            {parentCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setTab('requests')}
          className="rounded-2xl p-3 text-left border border-[var(--ack-border)] bg-[var(--ack-card)] hover:border-[#245477]/40 transition"
        >
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--ack-muted)]">Pending</p>
          <p
            className="text-xl font-extrabold tabular-nums mt-0.5"
            style={{ color: pendingCount > 0 ? DANGER : 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}
          >
            {pendingCount}
          </p>
        </button>
      </div>

      {/* 3 Clean Segmented Tabs */}
      <div className="flex gap-1 p-1 rounded-xl mb-4" style={{ background: 'var(--ack-surface-2)' }}>
        {(
          [
            { key: 'people', label: 'People', icon: Users, badge: 0 },
            { key: 'requests', label: 'Requests', icon: ClipboardCheck, badge: pendingCount },
            { key: 'activity', label: 'Activity', icon: Activity, badge: 0 },
          ] as const
        ).map(({ key, label, icon: Icon, badge }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className="flex-1 py-2 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5"
              style={active ? { background: ROYAL, color: '#fff' } : { color: 'var(--ack-muted)' }}
            >
              <Icon size={14} />
              <span>{label}</span>
              {badge > 0 && (
                <span
                  className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-full tabular-nums"
                  style={{ background: active ? '#fff' : DANGER, color: active ? ROYAL : '#fff' }}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 px-4 py-3 rounded-xl text-xs font-medium flex items-center justify-between gap-3"
          style={{ background: `${DANGER}12`, color: DANGER, border: `1px solid ${DANGER}30` }}
        >
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg('')} className="font-bold underline shrink-0">
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: PEOPLE */}
      {tab === 'people' && (
        <div>
          <div className="flex gap-2 mb-3 items-center">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ack-muted)] pointer-events-none" />
              <input
                type="text"
                className={`${inputCls} pl-8 text-xs`}
                placeholder="Search by name or email…"
                value={peopleQuery}
                onChange={(e) => setPeopleQuery(e.target.value)}
              />
            </div>
            <button
              type="button"
              onClick={loadUsers}
              className="w-9 h-9 rounded-xl flex items-center justify-center border border-[var(--ack-border)] bg-[var(--ack-card)] shrink-0"
              title="Refresh users"
            >
              <RefreshCw size={14} color={ROYAL} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>

          <div className="flex gap-1.5 mb-3 overflow-x-auto pb-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'parent', label: 'Parents' },
                { id: 'staff', label: 'Staff' },
                ...(isSuperAdmin ? [{ id: 'admin' as const, label: 'Admins' }] : []),
                { id: 'disabled', label: 'Disabled' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setPeopleFilter(f.id)}
                className="px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0"
                style={
                  peopleFilter === f.id
                    ? { background: ROYAL, color: '#fff' }
                    : { background: 'var(--ack-surface-2)', color: 'var(--ack-muted)' }
                }
              >
                {f.label}
              </button>
            ))}
          </div>

          <Card className="overflow-hidden divide-y divide-[var(--ack-border)]">
            {filteredUsers.map((u) => {
              const badge = roleBadgeStyle(u.role);
              const childCount = linksByParent.get(u.user_id)?.length || 0;
              const isSelf = u.user_id === currentUser?.id;
              return (
                <div key={u.user_id} className="p-3.5 flex items-center gap-3">
                  <Avatar name={u.full_name || u.email || '?'} size={36} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-sm font-bold truncate" style={{ color: 'var(--ack-heading)' }}>
                        {u.full_name || 'Unnamed User'}
                      </p>
                      {isSelf && <span className="text-[10px] font-bold text-[var(--ack-muted)]">(You)</span>}
                      {u.disabled_at && (
                        <span
                          className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full"
                          style={{ background: `${DANGER}18`, color: DANGER }}
                        >
                          Disabled
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--ack-muted)] truncate">{u.email}</p>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: badge.bg, color: badge.color }}>
                        {roleDisplay(u.role)}
                      </span>
                      {u.role === 'parent' && (
                        <span className="text-[10px] text-[var(--ack-muted)] flex items-center gap-1">
                          <Link size={10} /> {childCount} child{childCount === 1 ? '' : 'ren'}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setManagedUserId(u.user_id)}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold border border-[var(--ack-border)] bg-[var(--ack-surface-2)] hover:border-[#245477]/40 shrink-0"
                    style={{ color: ROYAL }}
                  >
                    Manage
                  </button>
                </div>
              );
            })}
            {!loading && filteredUsers.length === 0 && (
              <p className="p-8 text-sm text-center text-[var(--ack-muted)]">No matching accounts found.</p>
            )}
            {loading && allUsers.length === 0 && <p className="p-8 text-sm text-center text-[var(--ack-muted)]">Loading accounts…</p>}
          </Card>
        </div>
      )}

      {/* TAB 2: REQUESTS */}
      {tab === 'requests' && (
        <div>
          <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
            <div className="flex gap-1.5 overflow-x-auto">
              {(['pending', 'approved', 'rejected', 'all'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setRequestStatus(st)}
                  className="px-3 py-1.5 rounded-full text-[11px] font-bold capitalize whitespace-nowrap"
                  style={
                    requestStatus === st
                      ? { background: ROYAL, color: '#fff' }
                      : { background: 'var(--ack-surface-2)', color: 'var(--ack-muted)' }
                  }
                >
                  {st}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => loadRequests()}
              className="w-9 h-9 rounded-xl flex items-center justify-center border border-[var(--ack-border)] bg-[var(--ack-card)] shrink-0"
              title="Refresh requests"
            >
              <RefreshCw size={14} color={ROYAL} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>

          <ChangeRequestsList
            requests={requests}
            loading={loading}
            onApprove={async (id, note) => {
              const res = await approveChangeRequest(id, note);
              showToast(res?.message || 'Change request approved');
              await loadRequests();
              await refreshPendingBadge();
            }}
            onReject={async (id, note) => {
              const res = await rejectChangeRequest(id, note);
              showToast(res?.message || 'Change request rejected');
              await loadRequests();
              await refreshPendingBadge();
            }}
            showToast={showToast}
          />
        </div>
      )}

      {/* TAB 3: ACTIVITY */}
      {tab === 'activity' && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="flex-1 text-xs font-semibold rounded-xl px-3 py-2 border border-[var(--ack-border)] bg-[var(--ack-card)]"
              style={{ color: 'var(--ack-heading)' }}
            >
              <option value="">All Actions</option>
              <option value="role_changed">Role Changed</option>
              <option value="promoted_to_admin">Promoted to Admin</option>
              <option value="admin_revoked">Admin Revoked</option>
              <option value="account_disabled">Account Disabled</option>
              <option value="account_enabled">Account Enabled</option>
              <option value="parent_linked">Parent Linked</option>
              <option value="parent_unlinked">Parent Unlinked</option>
              <option value="change_request_approved">Request Approved</option>
              <option value="change_request_rejected">Request Rejected</option>
            </select>
            <button
              type="button"
              onClick={loadActivity}
              className="w-9 h-9 rounded-xl flex items-center justify-center border border-[var(--ack-border)] bg-[var(--ack-card)] shrink-0"
              title="Refresh activity"
            >
              <RefreshCw size={14} color={ROYAL} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>

          <Card className="overflow-hidden divide-y divide-[var(--ack-border)]">
            {logs.map((log) => {
              const badge = actionBadgeStyle(log.action_type);
              return (
                <div key={log.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <span
                      className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mb-1"
                      style={{ background: badge.bg, color: badge.color }}
                    >
                      {formatActionType(log.action_type)}
                    </span>
                    <p className="text-xs font-medium text-[var(--ack-heading)]">
                      {log.description || `${log.performed_by_name || 'System'} → ${log.target_user_name || 'User'}`}
                    </p>
                    <p className="text-[10px] text-[var(--ack-muted)] mt-0.5">
                      {log.performed_by_name || 'System'} · {new Date(log.performed_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              );
            })}
            {!loading && logs.length === 0 && (
              <p className="p-8 text-sm text-center text-[var(--ack-muted)]">No activity recorded for this filter yet.</p>
            )}
            {loading && logs.length === 0 && <p className="p-8 text-sm text-center text-[var(--ack-muted)]">Loading activity…</p>}
          </Card>
        </div>
      )}

      {/* UNIFIED MANAGE USER MODAL */}
      {managedUser && (
        <ManageUserModal
          user={managedUser}
          isSelf={managedUser.user_id === currentUser?.id}
          isSuperAdmin={isSuperAdmin}
          students={students}
          linkedStudentIds={linksByParent.get(managedUser.user_id) || []}
          onClose={() => setManagedUserId(null)}
          onChangeRole={async (newRole) => {
            await changeUserRole(managedUser.user_id, newRole);
            showToast(`Role updated to ${roleDisplay(newRole)}`);
            await loadUsers();
          }}
          onPromote={async (role) => {
            await promoteToAdmin(managedUser.user_id, role);
            showToast(`Promoted to ${roleDisplay(role)}`);
            await loadUsers();
          }}
          onRevoke={async () => {
            await revokeAdmin(managedUser.user_id, 'parent');
            showToast('Admin privileges revoked');
            await loadUsers();
          }}
          onToggleStatus={async (disable) => {
            await toggleAccountStatus(managedUser.user_id, disable);
            showToast(disable ? 'Account disabled' : 'Account re-enabled');
            await loadUsers();
          }}
          onLinkStudent={async (studentId) => {
            await manualLinkParentStudent(managedUser.user_id, studentId);
            showToast('Student linked to parent');
          }}
          onUnlinkStudent={async (studentId) => {
            await removeParentStudentLink(managedUser.user_id, studentId);
            showToast('Student link removed');
          }}
          getActiveLinkingCodes={getActiveLinkingCodes}
          revokeLinkingCode={revokeLinkingCode}
          showToast={showToast}
        />
      )}
    </div>
  );
}

// ─── Unified Manage User Modal ───────────────────────────────────────────────

interface ManageUserModalProps {
  user: AdminUserRow;
  isSelf: boolean;
  isSuperAdmin: boolean;
  students: Student[];
  linkedStudentIds: string[];
  onClose: () => void;
  onChangeRole: (newRole: string) => Promise<void>;
  onPromote: (role: 'admin' | 'super_admin') => Promise<void>;
  onRevoke: () => Promise<void>;
  onToggleStatus: (disable: boolean) => Promise<void>;
  onLinkStudent: (studentId: string) => Promise<void>;
  onUnlinkStudent: (studentId: string) => Promise<void>;
  getActiveLinkingCodes: AdminPanelProps['getActiveLinkingCodes'];
  revokeLinkingCode: AdminPanelProps['revokeLinkingCode'];
  showToast: (msg: string, variant?: 'success' | 'error' | 'info') => void;
}

function ManageUserModal({
  user,
  isSelf,
  isSuperAdmin,
  students,
  linkedStudentIds,
  onClose,
  onChangeRole,
  onPromote,
  onRevoke,
  onToggleStatus,
  onLinkStudent,
  onUnlinkStudent,
  getActiveLinkingCodes,
  revokeLinkingCode,
  showToast,
}: ManageUserModalProps) {
  const [busy, setBusy] = React.useState(false);
  const [studentSearch, setStudentSearch] = React.useState('');
  const [codesForStudent, setCodesForStudent] = React.useState<Student | null>(null);
  const [confirmAction, setConfirmAction] = React.useState<'disable' | 'enable' | 'revoke' | null>(null);

  const isTargetAdmin = isAdminRole(user.role);
  const studentMap = React.useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);
  const linkedStudents = React.useMemo(
    () => linkedStudentIds.map((id) => studentMap.get(id)).filter((s): s is Student => Boolean(s)),
    [linkedStudentIds, studentMap]
  );

  const matchingUnlinked = React.useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return [];
    const linkedSet = new Set(linkedStudentIds);
    return students
      .filter((s) => !linkedSet.has(s.id))
      .filter((s) => displayName(s).toLowerCase().includes(q) || (s.admission_id || '').toLowerCase().includes(q))
      .slice(0, 6);
  }, [students, linkedStudentIds, studentSearch]);

  async function run(fn: () => Promise<void>, fallbackErr: string) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      showToast(getErrorMessage(e, fallbackErr), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Manage Account" onClose={onClose} wide>
      <div className="flex items-center gap-3 mb-4 pb-4 border-b border-[var(--ack-border)]">
        <Avatar name={user.full_name || user.email || '?'} size={44} />
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold truncate" style={{ color: 'var(--ack-heading)' }}>
            {user.full_name || 'Unnamed User'}
          </p>
          <p className="text-xs text-[var(--ack-muted)] truncate">{user.email}</p>
        </div>
        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0" style={roleBadgeStyle(user.role)}>
          {roleDisplay(user.role)}
        </span>
      </div>

      {/* Role Section */}
      {!isSelf && (
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--ack-muted)] mb-2">Role</p>
          {!isTargetAdmin ? (
            <div className="space-y-2">
              <div className="flex gap-1.5 flex-wrap">
                {ROLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={busy || user.role === opt.value}
                    onClick={() => run(() => onChangeRole(opt.value), 'Failed to change role')}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold border transition disabled:opacity-50"
                    style={
                      user.role === opt.value
                        ? { background: ROYAL, color: '#fff', borderColor: ROYAL }
                        : { background: 'var(--ack-surface-2)', color: 'var(--ack-heading)', borderColor: 'var(--ack-border)' }
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {isSuperAdmin && !user.disabled_at && (
                <div className="flex gap-2 pt-1 flex-wrap">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => run(() => onPromote('admin'), 'Failed to promote to Admin')}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-[var(--ack-border)]"
                    style={{ color: NAVY, background: 'var(--ack-card)' }}
                  >
                    <Shield size={13} /> Promote to Admin
                  </button>
                </div>
              )}
            </div>
          ) : isSuperAdmin ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmAction('revoke')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border"
              style={{ color: DANGER, borderColor: `${DANGER}40`, background: `${DANGER}0D` }}
            >
              Revoke Admin Privileges
            </button>
          ) : (
            <p className="text-xs text-[var(--ack-muted)]">Only a Super Admin can modify another admin account.</p>
          )}
        </div>
      )}

      {/* Linked Children Section (for parents) */}
      {user.role === 'parent' && (
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--ack-muted)] mb-2">
            Linked Children ({linkedStudents.length})
          </p>
          <div className="space-y-2 mb-3">
            {linkedStudents.map((st) => (
              <div key={st.id} className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--ack-surface-2)]">
                <Avatar name={displayName(st)} size={28} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold truncate" style={{ color: 'var(--ack-heading)' }}>
                    {displayName(st)}
                  </p>
                  <p className="text-[10px] text-[var(--ack-muted)]">{st.admission_id || 'No ID'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCodesForStudent(st)}
                  className="p-1.5 rounded-lg bg-[var(--ack-card)] border border-[var(--ack-border)]"
                  title="View active linking codes"
                >
                  <Key size={12} color={ROYAL} />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => onUnlinkStudent(st.id), 'Failed to remove link')}
                  className="p-1.5 rounded-lg bg-[var(--ack-card)] border border-[var(--ack-border)]"
                  title="Unlink child"
                >
                  <X size={12} color={DANGER} />
                </button>
              </div>
            ))}
            {linkedStudents.length === 0 && <p className="text-xs text-[var(--ack-muted)] py-2">No students linked to this parent yet.</p>}
          </div>

          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ack-muted)] pointer-events-none" />
            <input
              type="text"
              className={`${inputCls} pl-8 text-xs`}
              placeholder="Search student name or admission ID to link…"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
            />
          </div>
          {studentSearch.trim().length > 0 && (
            <div className="mt-2 rounded-xl border border-[var(--ack-border)] overflow-hidden divide-y divide-[var(--ack-border)]">
              {matchingUnlinked.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await onLinkStudent(st.id);
                      setStudentSearch('');
                    }, 'Failed to link student')
                  }
                  className="w-full px-3 py-2 flex items-center gap-2 text-left bg-[var(--ack-card)] hover:bg-[var(--ack-surface-2)]"
                >
                  <Avatar name={displayName(st)} size={24} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold truncate" style={{ color: 'var(--ack-heading)' }}>
                      {displayName(st)}
                    </p>
                    <p className="text-[10px] text-[var(--ack-muted)]">{st.admission_id || 'No ID'}</p>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white" style={{ background: ROYAL }}>
                    Link
                  </span>
                </button>
              ))}
              {matchingUnlinked.length === 0 && (
                <p className="text-xs text-[var(--ack-muted)] text-center py-2.5">No matching unlinked students.</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Account Status */}
      {!isSelf && (!isTargetAdmin || isSuperAdmin) && (
        <div className="pt-4 border-t border-[var(--ack-border)] flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold" style={{ color: 'var(--ack-heading)' }}>
              {user.disabled_at ? 'Account is disabled' : 'Account is active'}
            </p>
            <p className="text-[11px] text-[var(--ack-muted)]">
              {user.disabled_at ? 'Re-enable to restore sign-in access.' : 'Disable to immediately block sign-in.'}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmAction(user.disabled_at ? 'enable' : 'disable')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold shrink-0"
            style={user.disabled_at ? { background: `${SUCCESS}1A`, color: '#15803D' } : { background: `${DANGER}14`, color: DANGER }}
          >
            {user.disabled_at ? 'Re-enable' : 'Disable'}
          </button>
        </div>
      )}

      {codesForStudent && (
        <ViewActiveLinkingCodesModal
          student={codesForStudent}
          onGetCodes={getActiveLinkingCodes}
          onRevoke={revokeLinkingCode}
          onClose={() => setCodesForStudent(null)}
        />
      )}

      {confirmAction === 'disable' && (
        <ConfirmDialog
          title="Disable this account?"
          message={`${user.full_name || user.email} will be signed out and unable to log in until re-enabled.`}
          confirmLabel="Disable"
          onCancel={() => setConfirmAction(null)}
          onConfirm={() =>
            run(async () => {
              await onToggleStatus(true);
              setConfirmAction(null);
            }, 'Failed to disable account')
          }
        />
      )}
      {confirmAction === 'enable' && (
        <ConfirmDialog
          title="Re-enable this account?"
          message={`Restore login access for ${user.full_name || user.email}?`}
          confirmLabel="Re-enable"
          onCancel={() => setConfirmAction(null)}
          onConfirm={() =>
            run(async () => {
              await onToggleStatus(false);
              setConfirmAction(null);
            }, 'Failed to re-enable account')
          }
        />
      )}
      {confirmAction === 'revoke' && (
        <ConfirmDialog
          title="Revoke admin privileges?"
          message={`Remove admin access from ${user.full_name || user.email} and revert their role to Parent?`}
          confirmLabel="Revoke Admin"
          onCancel={() => setConfirmAction(null)}
          onConfirm={() =>
            run(async () => {
              await onRevoke();
              setConfirmAction(null);
            }, 'Failed to revoke admin privileges')
          }
        />
      )}
    </Modal>
  );
}

// ─── Change Requests List ────────────────────────────────────────────────────

function ChangeRequestsList({
  requests,
  loading,
  onApprove,
  onReject,
  showToast,
}: {
  requests: ParentChangeRequest[];
  loading: boolean;
  onApprove: (id: string, note?: string) => Promise<void>;
  onReject: (id: string, note?: string) => Promise<void>;
  showToast: (msg: string, variant?: 'success' | 'error' | 'info') => void;
}) {
  const [notes, setNotes] = React.useState<Record<string, string>>({});
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function decide(kind: 'approve' | 'reject', req: ParentChangeRequest) {
    setBusyId(req.id);
    try {
      const note = notes[req.id]?.trim() || undefined;
      if (kind === 'approve') await onApprove(req.id, note);
      else await onReject(req.id, note);
      setNotes((prev) => {
        const next = { ...prev };
        delete next[req.id];
        return next;
      });
    } catch (e) {
      showToast(getErrorMessage(e, `Could not ${kind} request`), 'error');
    } finally {
      setBusyId(null);
    }
  }

  if (loading && requests.length === 0) {
    return <p className="p-8 text-sm text-center text-[var(--ack-muted)]">Loading requests…</p>;
  }
  if (requests.length === 0) {
    return <p className="p-8 text-sm text-center text-[var(--ack-muted)]">No change requests here right now.</p>;
  }

  return (
    <div className="space-y-3">
      {requests.map((req) => {
        const isPending = req.status === 'pending';
        const isBusy = busyId === req.id;
        return (
          <Card key={req.id} className="p-4">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate" style={{ color: 'var(--ack-heading)' }}>
                  {req.student_name}
                </p>
                <p className="text-[11px] text-[var(--ack-muted)]">
                  {fieldLabelFor(req.field_name)} · by {req.parent_name || 'Parent'} · {new Date(req.submitted_at).toLocaleDateString()}
                </p>
              </div>
              <span
                className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0"
                style={
                  req.status === 'approved'
                    ? { background: `${SUCCESS}18`, color: '#15803D' }
                    : req.status === 'rejected'
                      ? { background: `${DANGER}18`, color: DANGER }
                      : { background: `${WARNING}18`, color: '#B45309' }
                }
              >
                {req.status}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3 text-xs">
              <div className="rounded-xl p-2.5 bg-[var(--ack-surface-2)]">
                <p className="text-[10px] font-bold uppercase text-[var(--ack-muted)] mb-0.5">Current</p>
                <p className="text-[var(--ack-text)] break-words">{req.old_value || '—'}</p>
              </div>
              <div className="rounded-xl p-2.5" style={{ background: `${ROYAL}10` }}>
                <p className="text-[10px] font-bold uppercase mb-0.5" style={{ color: ROYAL }}>
                  Requested
                </p>
                <p className="font-semibold break-words" style={{ color: 'var(--ack-heading)' }}>
                  {req.new_value}
                </p>
              </div>
            </div>

            {isPending ? (
              <div className="space-y-2">
                <input
                  type="text"
                  className={`${inputCls} text-xs`}
                  placeholder="Optional reviewer note…"
                  value={notes[req.id] || ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => decide('approve', req)}
                    className="flex-1 py-2 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 disabled:opacity-50"
                    style={{ background: SUCCESS }}
                  >
                    <CheckCircle size={14} /> Approve
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => decide('reject', req)}
                    className="flex-1 py-2 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 disabled:opacity-50"
                    style={{ background: DANGER }}
                  >
                    <XCircle size={14} /> Reject
                  </button>
                </div>
              </div>
            ) : (
              req.reviewer_notes && (
                <p className="text-[11px] text-[var(--ack-muted)]">
                  Note: <span className="text-[var(--ack-text)]">{req.reviewer_notes}</span>
                </p>
              )
            )}
          </Card>
        );
      })}
    </div>
  );
}

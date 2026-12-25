import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle,
  ClipboardCheck,
  Key,
  Link,
  RefreshCw,
  Search,
  Shield,
  Users,
  X,
  XCircle,
} from '../icons';
import { Avatar, Card, ConfirmDialog, inputCls, Modal } from '../components/ui';
import { useToast } from '../components/Toast';
import { ViewActiveLinkingCodesModal } from './linkingCodes';
import { UserManagementPanel } from './userManagement';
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
  UserPermissions,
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
  onOpenStaffManager?: () => void;
  userPermissions?: UserPermissions[];
  onCreateStaffAccount?: (data: {
    email: string;
    password: string;
    name: string;
    role: 'captain' | 'coach' | 'vice_captain' | 'senior_player';
    permissions?: Record<
      'can_mark_attendance' | 'can_manage_students' | 'can_add_achievements' | 'can_register_tournaments' | 'can_promote_belts',
      boolean
    >;
  }) => Promise<void>;
  onResetStaffPassword?: (userId: string) => Promise<string>;
  onDeleteStaffUser?: (userId: string) => Promise<void>;
  onUpdateUserPermissions?: (
    userId: string,
    permissions: Record<
      'can_mark_attendance' | 'can_manage_students' | 'can_add_achievements' | 'can_register_tournaments' | 'can_promote_belts',
      boolean
    >
  ) => Promise<void>;
}

type AdminTab = 'people' | 'requests' | 'activity';
type PeopleFilter = 'all' | 'parent' | 'unlinked' | 'staff' | 'admin' | 'disabled';

const ROLE_OPTIONS = [
  { value: 'parent', label: 'Parent' },
  { value: 'senior_player', label: 'Senior Player' },
  { value: 'vice_captain', label: 'Vice Captain' },
  { value: 'coach', label: 'Coach' },
  { value: 'captain', label: 'Captain' },
] as const;

function roleDisplay(role: string): string {
  switch (role) {
    case 'captain':
    case 'super_admin':
    case 'admin':
      return 'Captain';
    case 'coach':
      return 'Coach';
    case 'vice_captain':
      return 'Vice Captain';
    case 'senior_player':
      return 'Senior Player';
    case 'parent':
      return 'Parent';
    default:
      return role || 'No Role';
  }
}

function roleBadgeStyle(role: string): { bg: string; color: string } {
  if (role === 'captain' || role === 'super_admin' || role === 'admin') return { bg: `${GOLD}24`, color: '#9A6F04' };
  if (role === 'coach' || role === 'vice_captain') return { bg: `${ROYAL}1A`, color: ROYAL };
  if (role === 'senior_player') return { bg: `${SUCCESS}18`, color: '#15803D' };
  return { bg: 'var(--ack-surface-2)', color: 'var(--ack-muted)' };
}

function actionBadgeStyle(action: string): { bg: string; color: string; dot: string } {
  if (
    action.includes('created') ||
    action.includes('linked') ||
    action.includes('promoted') ||
    action.includes('enabled') ||
    action.includes('approved')
  ) {
    return { bg: `${SUCCESS}18`, color: '#15803D', dot: SUCCESS };
  }
  if (
    action.includes('disabled') ||
    action.includes('revoked') ||
    action.includes('demoted') ||
    action.includes('unlinked') ||
    action.includes('rejected') ||
    action.includes('deleted')
  ) {
    return { bg: `${DANGER}18`, color: DANGER, dot: DANGER };
  }
  if (action.includes('changed') || action.includes('modified') || action.includes('reset')) {
    return { bg: `${WARNING}18`, color: '#B45309', dot: WARNING };
  }
  return { bg: 'var(--ack-surface-2)', color: 'var(--ack-muted)', dot: '#9CA3AF' };
}

function formatActionType(action: string): string {
  return action
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function relativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
}

function dayBucketLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Earlier';
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dateStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((todayStart - dateStart) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function groupLogsByDay(logs: AdminActivityLog[]): { label: string; items: AdminActivityLog[] }[] {
  const groups: { label: string; items: AdminActivityLog[] }[] = [];
  const indexMap = new Map<string, number>();
  logs.forEach((log) => {
    const label = dayBucketLabel(log.performed_at);
    const existingIdx = indexMap.get(label);
    if (existingIdx !== undefined) {
      groups[existingIdx].items.push(log);
    } else {
      indexMap.set(label, groups.length);
      groups.push({ label, items: [log] });
    }
  });
  return groups;
}

export function AdminPanelView(props: AdminPanelProps) {
  const {
    onClose,
    currentUser,
    profiles,
    parentLinks,
    students,
    getAllUsers,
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
    onOpenStaffManager,
    userPermissions = [],
    onCreateStaffAccount,
    onResetStaffPassword,
    onDeleteStaffUser,
    onUpdateUserPermissions,
  } = props;

  const { showToast, ToastComponent } = useToast();
  const [tab, setTab] = React.useState<AdminTab>('people');
  const [showStaffModal, setShowStaffModal] = React.useState(false);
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

  // Selected user: shown in right pane on desktop (lg+) and modal on mobile (< lg)
  const [selectedUserId, setSelectedUserId] = React.useState<string | null>(null);
  const [mobileModalOpen, setMobileModalOpen] = React.useState(false);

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

  const studentMap = React.useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const linksByParent = React.useMemo(() => {
    const map = new Map<string, string[]>();
    parentLinks.forEach((l) => {
      const list = map.get(l.parent_id);
      if (list) list.push(l.student_id);
      else map.set(l.parent_id, [l.student_id]);
    });
    return map;
  }, [parentLinks]);

  const visibleUsers = React.useMemo(
    () => (isSuperAdmin ? allUsers : allUsers.filter((u) => !isAdminRole(u.role))),
    [allUsers, isSuperAdmin]
  );

  const unlinkedParentsCount = React.useMemo(
    () => visibleUsers.filter((u) => u.role === 'parent' && !u.disabled_at && (linksByParent.get(u.user_id)?.length || 0) === 0).length,
    [visibleUsers, linksByParent]
  );

  const disabledCount = React.useMemo(() => visibleUsers.filter((u) => Boolean(u.disabled_at)).length, [visibleUsers]);

  const filteredUsers = React.useMemo(() => {
    const q = peopleQuery.trim().toLowerCase();
    return visibleUsers.filter((u) => {
      const linkCount = linksByParent.get(u.user_id)?.length || 0;
      if (peopleFilter === 'parent' && u.role !== 'parent') return false;
      if (peopleFilter === 'unlinked' && !(u.role === 'parent' && !u.disabled_at && linkCount === 0)) return false;
      if (peopleFilter === 'staff' && !['coach', 'vice_captain', 'senior_player'].includes(u.role)) return false;
      if (peopleFilter === 'admin' && !isAdminRole(u.role)) return false;
      if (peopleFilter === 'disabled' && !u.disabled_at) return false;
      if (!q) return true;
      return (u.full_name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q);
    });
  }, [visibleUsers, peopleFilter, peopleQuery, linksByParent]);

  // Keep desktop inspector populated when viewing People
  const activeUser = React.useMemo(() => {
    if (!selectedUserId) return filteredUsers[0] || null;
    return allUsers.find((u) => u.user_id === selectedUserId) || filteredUsers[0] || null;
  }, [allUsers, filteredUsers, selectedUserId]);

  const groupedLogs = React.useMemo(() => groupLogsByDay(logs), [logs]);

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

  function openUserInspector(userId: string) {
    setSelectedUserId(userId);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileModalOpen(true);
    }
  }

  const inspectorNode = activeUser ? (
    <AccountInspector
      user={activeUser}
      isSelf={activeUser.user_id === currentUser?.id}
      isSuperAdmin={isSuperAdmin}
      students={students}
      studentMap={studentMap}
      linkedStudentIds={linksByParent.get(activeUser.user_id) || []}
      onChangeRole={async (newRole) => {
        await changeUserRole(activeUser.user_id, newRole);
        showToast(`Role updated to ${roleDisplay(newRole)}`);
        await loadUsers();
      }}
      onRevoke={async () => {
        await revokeAdmin(activeUser.user_id, 'parent');
        showToast('Admin privileges revoked');
        await loadUsers();
      }}
      onToggleStatus={async (disable) => {
        await toggleAccountStatus(activeUser.user_id, disable);
        showToast(disable ? 'Account disabled' : 'Account re-enabled');
        await loadUsers();
      }}
      onLinkStudent={async (studentId) => {
        await manualLinkParentStudent(activeUser.user_id, studentId);
        showToast('Student linked to parent');
      }}
      onUnlinkStudent={async (studentId) => {
        await removeParentStudentLink(activeUser.user_id, studentId);
        showToast('Student link removed');
      }}
      getActiveLinkingCodes={getActiveLinkingCodes}
      revokeLinkingCode={revokeLinkingCode}
      showToast={showToast}
    />
  ) : (
    <div className="p-8 text-center">
      <Users size={28} color="#9CA3AF" className="mx-auto mb-2 opacity-60" />
      <p className="text-xs text-[var(--ack-muted)]">Select an account from the list to inspect or manage it.</p>
    </div>
  );

  const kpiCards = [
    {
      label: 'Total Users',
      value: visibleUsers.length,
      icon: Users,
      tint: ROYAL,
      active: tab === 'people' && peopleFilter === 'all',
      onClick: () => {
        setTab('people');
        setPeopleFilter('all');
      },
    },
    {
      label: 'Unlinked Parents',
      value: unlinkedParentsCount,
      icon: unlinkedParentsCount > 0 ? AlertTriangle : Link,
      tint: unlinkedParentsCount > 0 ? WARNING : SUCCESS,
      active: tab === 'people' && peopleFilter === 'unlinked',
      onClick: () => {
        setTab('people');
        setPeopleFilter('unlinked');
      },
    },
    {
      label: 'Pending Requests',
      value: pendingCount,
      icon: ClipboardCheck,
      tint: pendingCount > 0 ? DANGER : ROYAL,
      active: tab === 'requests',
      onClick: () => {
        setTab('requests');
        setRequestStatus('pending');
      },
    },
    {
      label: 'Disabled',
      value: disabledCount,
      icon: XCircle,
      tint: disabledCount > 0 ? DANGER : '#6B7280',
      active: tab === 'people' && peopleFilter === 'disabled',
      onClick: () => {
        setTab('people');
        setPeopleFilter('disabled');
      },
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-2xl lg:max-w-6xl mx-auto pb-24 sm:pb-8">
      {ToastComponent}

      {/* Top Meta Row */}
      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
        <p className="text-xs text-[var(--ack-muted)]">Accounts, parent links, update requests &amp; audit log</p>
        <div className="flex items-center gap-2 shrink-0">
          {(onCreateStaffAccount || onOpenStaffManager) && (
            <button
              type="button"
              onClick={() => {
                if (onCreateStaffAccount && onResetStaffPassword && onDeleteStaffUser && onUpdateUserPermissions) {
                  setShowStaffModal(true);
                } else {
                  onOpenStaffManager?.();
                }
              }}
              className="px-2.5 py-1 rounded-full text-[11px] font-bold border border-[var(--ack-border)] bg-[var(--ack-card)] hover:border-[#245477]/40 transition"
              style={{ color: ROYAL }}
            >
              Staff &amp; Permissions
            </button>
          )}
          <span
            className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide shrink-0"
            style={{ background: isSuperAdmin ? GOLD : ROYAL, color: isSuperAdmin ? NAVY : '#fff' }}
          >
            {isSuperAdmin ? 'Captain' : 'Captain'}
          </span>
        </div>
      </div>

      {/* 4 Icon-Anchored KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="rounded-2xl p-3 text-left border bg-[var(--ack-card)] transition active:scale-[0.98]"
              style={{
                borderColor: kpi.active ? kpi.tint : 'var(--ack-border)',
                boxShadow: kpi.active ? `0 0 0 1px ${kpi.tint}` : 'none',
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--ack-muted)] truncate">{kpi.label}</span>
                <span className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${kpi.tint}1A` }}>
                  <Icon size={13} color={kpi.tint} />
                </span>
              </div>
              <p
                className="text-xl font-extrabold tabular-nums"
                style={{
                  color: kpi.value > 0 && (kpi.tint === DANGER || kpi.tint === WARNING) ? kpi.tint : 'var(--ack-heading)',
                  fontFamily: 'Poppins, sans-serif',
                }}
              >
                {kpi.value}
              </p>
            </button>
          );
        })}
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

      {/* TAB 1: PEOPLE (Responsive Split-Pane on Desktop, Cards + Modal on Mobile) */}
      {tab === 'people' && (
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-4 lg:items-start">
          <div className="min-w-0">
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
                  { id: 'unlinked', label: `Unlinked${unlinkedParentsCount > 0 ? ` (${unlinkedParentsCount})` : ''}` },
                  { id: 'staff', label: 'Staff' },
                  ...(isSuperAdmin ? [{ id: 'admin' as const, label: 'Captains' }] : []),
                  { id: 'disabled', label: 'Disabled' },
                ] as const
              ).map((f) => {
                const isActive = peopleFilter === f.id;
                const highlightWarn = f.id === 'unlinked' && unlinkedParentsCount > 0 && !isActive;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPeopleFilter(f.id)}
                    className="px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 transition"
                    style={
                      isActive
                        ? { background: f.id === 'unlinked' ? WARNING : ROYAL, color: '#fff' }
                        : highlightWarn
                          ? { background: `${WARNING}18`, color: '#B45309' }
                          : { background: 'var(--ack-surface-2)', color: 'var(--ack-muted)' }
                    }
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <Card className="overflow-hidden divide-y divide-[var(--ack-border)]">
              {filteredUsers.map((u) => {
                const badge = roleBadgeStyle(u.role);
                const childIds = linksByParent.get(u.user_id) || [];
                const childNames = childIds.map((id) => studentMap.get(id)).filter((s): s is Student => Boolean(s));
                const isSelf = u.user_id === currentUser?.id;
                const isSelected = activeUser?.user_id === u.user_id;
                const isUnlinkedParent = u.role === 'parent' && !u.disabled_at && childIds.length === 0;
                return (
                  <button
                    key={u.user_id}
                    type="button"
                    onClick={() => openUserInspector(u.user_id)}
                    className={`w-full p-3.5 flex items-start gap-3 text-left transition ${u.disabled_at ? 'opacity-70' : ''}`}
                    style={{
                      background: isSelected ? `${ROYAL}0D` : 'transparent',
                      borderLeft: isSelected ? `3px solid ${ROYAL}` : '3px solid transparent',
                    }}
                  >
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
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{ background: badge.bg, color: badge.color }}
                        >
                          {roleDisplay(u.role)}
                        </span>
                        {isUnlinkedParent && (
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1"
                            style={{ background: `${WARNING}1E`, color: '#B45309' }}
                          >
                            <AlertTriangle size={10} /> Needs Link
                          </span>
                        )}
                        {u.role === 'parent' && childNames.length > 0 && (
                          <>
                            {childNames.slice(0, 2).map((st) => (
                              <span
                                key={st.id}
                                className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[var(--ack-surface-2)] text-[var(--ack-text)] truncate max-w-[140px]"
                              >
                                {displayName(st)}
                              </span>
                            ))}
                            {childNames.length > 2 && (
                              <span className="text-[10px] font-bold text-[var(--ack-muted)]">+{childNames.length - 2} more</span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] font-bold shrink-0 self-center lg:hidden" style={{ color: ROYAL }}>
                      Manage ›
                    </span>
                  </button>
                );
              })}
              {!loading && filteredUsers.length === 0 && (
                <p className="p-8 text-sm text-center text-[var(--ack-muted)]">
                  {peopleFilter === 'unlinked' ? 'Every active parent is linked to at least one student.' : 'No matching accounts found.'}
                </p>
              )}
              {loading && allUsers.length === 0 && <p className="p-8 text-sm text-center text-[var(--ack-muted)]">Loading accounts…</p>}
            </Card>
          </div>

          {/* Desktop Right-Pane Live Inspector */}
          <Card className="hidden lg:block sticky top-20 overflow-hidden">{inspectorNode}</Card>
        </div>
      )}

      {/* Mobile Inspector Modal */}
      {mobileModalOpen && activeUser && (
        <Modal title="Manage Account" onClose={() => setMobileModalOpen(false)} wide>
          {inspectorNode}
        </Modal>
      )}

      {/* Staff & Permissions Modal */}
      {showStaffModal && onCreateStaffAccount && onResetStaffPassword && onDeleteStaffUser && onUpdateUserPermissions && (
        <UserManagementPanel
          profiles={profiles}
          userPermissions={userPermissions}
          onCreate={async (payload) => {
            await onCreateStaffAccount(payload);
            await loadUsers();
          }}
          onResetPassword={onResetStaffPassword}
          onDeleteUser={async (id) => {
            await onDeleteStaffUser(id);
            await loadUsers();
          }}
          onUpdatePermissions={onUpdateUserPermissions}
          onClose={() => setShowStaffModal(false)}
        />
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
                  {st === 'pending' && pendingCount > 0 ? ` (${pendingCount})` : ''}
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
            statusFilter={requestStatus}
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

      {/* TAB 3: ACTIVITY (Grouped by Day + Relative Timestamps) */}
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

          {!loading && groupedLogs.length === 0 ? (
            <Card className="p-8 text-center">
              <Activity size={26} color="#9CA3AF" className="mx-auto mb-2 opacity-60" />
              <p className="text-sm text-[var(--ack-muted)]">No activity recorded for this filter yet.</p>
            </Card>
          ) : loading && logs.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-sm text-[var(--ack-muted)]">Loading activity…</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {groupedLogs.map((group) => (
                <div key={group.label}>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--ack-muted)] px-1 mb-2">{group.label}</p>
                  <Card className="overflow-hidden divide-y divide-[var(--ack-border)]">
                    {group.items.map((log) => {
                      const badge = actionBadgeStyle(log.action_type);
                      return (
                        <div key={log.id} className="p-3.5 flex items-start gap-3">
                          <span className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0" style={{ background: badge.dot }} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                              <span
                                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                                style={{ background: badge.bg, color: badge.color }}
                              >
                                {formatActionType(log.action_type)}
                              </span>
                              <span
                                className="text-[10px] font-medium text-[var(--ack-muted)] tabular-nums shrink-0"
                                title={new Date(log.performed_at).toLocaleString()}
                              >
                                {relativeTime(log.performed_at)}
                              </span>
                            </div>
                            <p className="text-xs font-medium text-[var(--ack-heading)]">
                              {log.description || `${log.performed_by_name || 'System'} → ${log.target_user_name || 'User'}`}
                            </p>
                            <p className="text-[10px] text-[var(--ack-muted)] mt-0.5">by {log.performed_by_name || 'System'}</p>
                          </div>
                        </div>
                      );
                    })}
                  </Card>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Shared Account Inspector (Desktop Split-Pane + Mobile Modal) ────────────

interface AccountInspectorProps {
  user: AdminUserRow;
  isSelf: boolean;
  isSuperAdmin: boolean;
  students: Student[];
  studentMap: Map<string, Student>;
  linkedStudentIds: string[];
  onChangeRole: (newRole: string) => Promise<void>;
  onRevoke: () => Promise<void>;
  onToggleStatus: (disable: boolean) => Promise<void>;
  onLinkStudent: (studentId: string) => Promise<void>;
  onUnlinkStudent: (studentId: string) => Promise<void>;
  getActiveLinkingCodes: AdminPanelProps['getActiveLinkingCodes'];
  revokeLinkingCode: AdminPanelProps['revokeLinkingCode'];
  showToast: (msg: string, variant?: 'success' | 'error' | 'info') => void;
}

function AccountInspector({
  user,
  isSelf,
  isSuperAdmin,
  students,
  studentMap,
  linkedStudentIds,
  onChangeRole,
  onRevoke,
  onToggleStatus,
  onLinkStudent,
  onUnlinkStudent,
  getActiveLinkingCodes,
  revokeLinkingCode,
  showToast,
}: AccountInspectorProps) {
  const [busy, setBusy] = React.useState(false);
  const [studentSearch, setStudentSearch] = React.useState('');
  const [codesForStudent, setCodesForStudent] = React.useState<Student | null>(null);
  const [confirmAction, setConfirmAction] = React.useState<'disable' | 'enable' | 'revoke' | null>(null);

  React.useEffect(() => {
    setStudentSearch('');
    setConfirmAction(null);
  }, [user.user_id]);

  const isTargetAdmin = isAdminRole(user.role);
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
    <div className="p-4">
      <div className="flex items-center gap-3 mb-4 pb-4 border-b border-[var(--ack-border)]">
        <Avatar name={user.full_name || user.email || '?'} size={44} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold truncate" style={{ color: 'var(--ack-heading)' }}>
            {user.full_name || 'Unnamed User'}
          </p>
          <p className="text-[11px] text-[var(--ack-muted)] truncate">{user.email}</p>
        </div>
        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0" style={roleBadgeStyle(user.role)}>
          {roleDisplay(user.role)}
        </span>
      </div>

      {/* Role Section */}
      {!isSelf && (
        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--ack-muted)] mb-2">
            Role (Captain &gt; Coach = Vice Captain &gt; Senior Player &gt; Parent)
          </p>
          <div className="flex gap-1.5 flex-wrap">
            {ROLE_OPTIONS.map((opt) => {
              const isCurrent =
                user.role === opt.value || (opt.value === 'captain' && (user.role === 'admin' || user.role === 'super_admin'));
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={busy || isCurrent}
                  onClick={() => {
                    if (opt.value === 'captain') {
                      run(() => onChangeRole('captain'), 'Failed to assign Captain role');
                    } else if (isTargetAdmin) {
                      setConfirmAction('revoke');
                    } else {
                      run(() => onChangeRole(opt.value), 'Failed to change role');
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition disabled:opacity-60"
                  style={
                    isCurrent
                      ? {
                          background: opt.value === 'captain' ? GOLD : ROYAL,
                          color: opt.value === 'captain' ? NAVY : '#fff',
                          borderColor: opt.value === 'captain' ? GOLD : ROYAL,
                        }
                      : { background: 'var(--ack-surface-2)', color: 'var(--ack-heading)', borderColor: 'var(--ack-border)' }
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          {isTargetAdmin && isSuperAdmin && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmAction('revoke')}
              className="mt-2.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border"
              style={{ color: DANGER, borderColor: `${DANGER}40`, background: `${DANGER}0D` }}
            >
              Remove Captain Role
            </button>
          )}
        </div>
      )}

      {/* Linked Children Section (for parents) */}
      {user.role === 'parent' && (
        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--ack-muted)]">
              Linked Children ({linkedStudents.length})
            </p>
            {linkedStudents.length === 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: `${WARNING}1E`, color: '#B45309' }}>
                Needs Link
              </span>
            )}
          </div>
          <div className="space-y-1.5 mb-2.5">
            {linkedStudents.map((st) => (
              <div key={st.id} className="flex items-center gap-2 p-2 rounded-xl bg-[var(--ack-surface-2)]">
                <Avatar name={displayName(st)} size={26} />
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
          </div>

          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ack-muted)] pointer-events-none" />
            <input
              type="text"
              className={`${inputCls} pl-8 text-xs`}
              placeholder="Search student to link…"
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
              {user.disabled_at ? 'Account disabled' : 'Account active'}
            </p>
            <p className="text-[10px] text-[var(--ack-muted)]">
              {user.disabled_at ? 'Restore sign-in access.' : 'Immediately block sign-in.'}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmAction(user.disabled_at ? 'enable' : 'disable')}
            className="px-3 py-1.5 rounded-xl text-xs font-bold shrink-0"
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
          title="Remove Captain role?"
          message={`Remove Captain access from ${user.full_name || user.email} and revert their role to Parent?`}
          confirmLabel="Remove Captain"
          onCancel={() => setConfirmAction(null)}
          onConfirm={() =>
            run(async () => {
              await onRevoke();
              setConfirmAction(null);
            }, 'Failed to revoke admin privileges')
          }
        />
      )}
    </div>
  );
}

// ─── Change Requests List (Visual Diff Cards) ────────────────────────────────

function ChangeRequestsList({
  requests,
  statusFilter,
  loading,
  onApprove,
  onReject,
  showToast,
}: {
  requests: ParentChangeRequest[];
  statusFilter: 'pending' | 'approved' | 'rejected' | 'all';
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
    return (
      <Card className="p-8 text-center">
        {statusFilter === 'pending' ? (
          <>
            <CheckCircle size={28} color={SUCCESS} className="mx-auto mb-2" />
            <p className="text-sm font-bold" style={{ color: 'var(--ack-heading)' }}>
              All caught up!
            </p>
            <p className="text-xs text-[var(--ack-muted)] mt-0.5">No pending parent change requests right now.</p>
          </>
        ) : (
          <p className="text-sm text-[var(--ack-muted)]">No change requests found for this filter.</p>
        )}
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {requests.map((req) => {
        const isPending = req.status === 'pending';
        const isBusy = busyId === req.id;
        return (
          <Card key={req.id} className="p-4">
            <div className="flex items-start justify-between gap-2 mb-2.5">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate" style={{ color: 'var(--ack-heading)' }}>
                  {req.student_name}
                </p>
                <p className="text-[11px] text-[var(--ack-muted)]">
                  {fieldLabelFor(req.field_name)} · by {req.parent_name || 'Parent'} · {relativeTime(req.submitted_at)}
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

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3 text-xs">
              <div className="flex-1 rounded-xl p-2.5 bg-[var(--ack-surface-2)] min-w-0">
                <p className="text-[10px] font-bold uppercase text-[var(--ack-muted)] mb-0.5">Current</p>
                <p className="text-[var(--ack-muted)] line-through break-words">{req.old_value || '—'}</p>
              </div>
              <ArrowRight size={14} color={ROYAL} className="hidden sm:block shrink-0" />
              <div className="flex-1 rounded-xl p-2.5 min-w-0" style={{ background: `${ROYAL}12` }}>
                <p className="text-[10px] font-bold uppercase mb-0.5" style={{ color: ROYAL }}>
                  Requested
                </p>
                <p className="font-bold break-words" style={{ color: 'var(--ack-heading)' }}>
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

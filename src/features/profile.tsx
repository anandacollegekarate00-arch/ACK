import React from 'react';
import { Bell, Edit3, Mail, Phone, KeyRound, Moon, LogOut, RefreshCw, Shield, Plus, Trash2, ChevronRight, BookOpen } from '../icons';
import { Avatar, Card, PrimaryButton, Field, inputCls, Modal, ConfirmDialog, ProgressRing } from '../components/ui';
import { ROYAL, DANGER, WARNING, SUCCESS } from '../lib/theme';
import { isAdminRole, isStaffRole } from '../lib/permissions';
import { StudentProfilePage } from './/students';
import { MiniBarChart } from '../components/charts';
import { AttendanceOverview } from '../types';
import { UserManagementPanel } from './userManagement';
import { ChangeRequestsPanel, ChildSelector, EmptyState, LinkChildModal } from './parentDashboard';

export function EditProfileModal({ profile, onClose, onSave }) {
  const [name, setName] = React.useState(profile.name || '');
  const [position, setPosition] = React.useState(profile.position || '');
  const [phone, setPhone] = React.useState(profile.phone || '');
  const [photo, setPhoto] = React.useState(profile.avatar_url || '');
  const [error, setError] = React.useState('');

  function handleFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale,
          h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        setPhoto(canvas.toDataURL('image/jpeg', 0.85));
        setError('');
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  async function submit() {
    if (!name.trim()) {
      setError('Name is required.');
      return;
    }
    await onSave({ name: name.trim(), position, phone, avatar_url: photo });
  }

  return (
    <Modal title="Edit Profile" onClose={onClose}>
      <div className="flex flex-col items-center mb-4">
        <div className="relative">
          <Avatar name={name || profile.name} photo={photo} size={84} />
          <label
            className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full flex items-center justify-center shadow cursor-pointer"
            style={{ background: ROYAL }}
          >
            <Edit3 size={14} color="#fff" />
            <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
          </label>
        </div>
        <p className="text-[11px] text-[var(--ack-muted)] mt-2">Tap the icon to change your photo</p>
      </div>
      <Field label="Full name">
        <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Position / title">
        <input
          className={inputCls}
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          placeholder="e.g. Head Coach, Assistant Coach, Captain"
        />
      </Field>
      <Field label="Phone">
        <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} />
      </Field>
      {error && <p className="text-xs text-red-600 mb-3">{error}</p>}
      <PrimaryButton onClick={submit} className="w-full">
        Save Profile
      </PrimaryButton>
    </Modal>
  );
}

export function ChangePasswordModal({ supabaseClient, onClose, required = false }) {
  const [newPw, setNewPw] = React.useState('');
  const [confirmPw, setConfirmPw] = React.useState('');
  const [error, setError] = React.useState('');
  const [done, setDone] = React.useState(false);

  async function submit() {
    if (newPw.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      setError("Passwords don't match.");
      return;
    }
    const { error: err } = await supabaseClient.auth.updateUser({ password: newPw });
    if (err) {
      setError(err.message);
      return;
    }
    // Clear the forced-change flag so this isn't asked again next sign-in.
    const { data: sess } = await supabaseClient.auth.getSession();
    if (sess?.session?.user?.user_metadata?.must_change_password) {
      await supabaseClient.auth.updateUser({ data: { must_change_password: false } });
    }
    setDone(true);
  }

  return (
    <Modal title={required ? 'Set a New Password' : 'Change Password'} onClose={onClose} required={required}>
      {done ? (
        <p className="text-sm text-[var(--ack-text)]">Password updated. {required ? 'You can now continue.' : ''}</p>
      ) : (
        <>
          {required && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 mb-3">
              For your security, the one-time password issued by your coach must be replaced with one you choose. This is required before
              you can continue.
            </p>
          )}
          <Field label="New password">
            <input type="password" className={inputCls} value={newPw} onChange={(e) => setNewPw(e.target.value)} />
          </Field>
          <Field label="Confirm new password">
            <input type="password" className={inputCls} value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} />
          </Field>
          {error && <p className="text-xs text-red-600 mb-3">{error}</p>}
          <PrimaryButton onClick={submit} className="w-full">
            Update Password
          </PrimaryButton>
        </>
      )}
    </Modal>
  );
}

export function ProfileView({
  profile,
  user,
  profiles,
  userPermissions,
  onSignOut,
  onUpdateProfile,
  onCreateStaffAccount,
  onUpdateUserPermissions,
  onDeleteUser,
  onResetParentPassword,
  darkMode,
  onToggleDarkMode,
  push,
  supabaseClient,
  onOpenHistory,
}) {
  const [notifOn, setNotifOn] = React.useState(true);
  const [showPwModal, setShowPwModal] = React.useState(false);
  const [showEditModal, setShowEditModal] = React.useState(false);
  const [showUserManagement, setShowUserManagement] = React.useState(false);

  const canManageUsers = isStaffRole(profile.role);
  const canOpenAdminPanel = isAdminRole(profile.role);

  function roleLabel(role: string): string {
    if (role === 'captain') return 'Club Captain';
    if (role === 'senior_player') return 'Senior Player';
    if (role === 'admin') return 'Admin';
    if (role === 'super_admin') return 'Super Admin';
    if (role === 'parent') return 'Parent';
    return 'Coach';
  }

  const myPermissions = React.useMemo(() => userPermissions.find((p) => p.user_id === user.id) || null, [userPermissions, user.id]);

  return (
    <div className="p-4 sm:p-6 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto pb-24 sm:pb-6">
      <h1 className="text-xl font-extrabold mb-4" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
        My Profile
      </h1>
      <Card className="p-5 mb-4 flex flex-col items-center text-center relative">
        <button
          onClick={() => setShowEditModal(true)}
          className="absolute top-4 right-4 flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-full"
          style={{ background: `${ROYAL}14`, color: ROYAL }}
        >
          <Edit3 size={12} /> Edit
        </button>
        <Avatar name={profile.name || user.email} photo={profile.avatar_url} size={72} />
        <p className="font-extrabold text-base mt-3" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
          {profile.name || user.email}
        </p>
        <p className="text-xs text-[var(--ack-muted)]">{profile.position || roleLabel(profile.role)}</p>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-3 text-xs text-[var(--ack-muted)]">
          <span className="flex items-center gap-1 break-all">
            <Mail size={12} />
            {user.email}
          </span>
          {profile.phone && (
            <span className="flex items-center gap-1">
              <Phone size={12} />
              {profile.phone}
            </span>
          )}
        </div>
        <span
          className="mt-3 text-[11px] font-bold px-3 py-1 rounded-full"
          style={{
            background: profile.role === 'super_admin' ? '#fbbf2420' : profile.role === 'admin' ? '#3b82f620' : `${ROYAL}1A`,
            color: profile.role === 'super_admin' ? '#b45309' : profile.role === 'admin' ? '#3b82f6' : ROYAL,
          }}
        >
          {roleLabel(profile.role)}
        </span>
      </Card>

      {profile.role === 'senior_player' && (
        <Card className="p-4 mb-4">
          <p className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: ROYAL }}>
            Your Permissions
          </p>
          <div className="space-y-2">
            {[
              { key: 'can_mark_attendance', label: 'Mark Attendance' },
              { key: 'can_manage_students', label: 'Manage Students' },
              { key: 'can_add_achievements', label: 'Log Achievements' },
              { key: 'can_register_tournaments', label: 'Manage Tournaments' },
              { key: 'can_promote_belts', label: 'Promote Belts' },
            ].map(({ key, label }) => {
              const allowed = Boolean(myPermissions?.[key]);
              return (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-sm text-[var(--ack-text)]">{label}</span>
                  <span
                    className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                    style={
                      allowed
                        ? { background: '#D1FAE5', color: '#065F46' }
                        : { background: 'var(--ack-surface-2)', color: 'var(--ack-muted)' }
                    }
                  >
                    {allowed ? 'Allowed' : 'View only'}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card className="divide-y divide-[var(--ack-border)] mb-4">
        <div className="flex items-center justify-between px-4 py-3.5">
          <span className="flex items-center gap-2 text-sm text-[var(--ack-text)]">
            <Moon size={16} color="var(--ack-heading)" />
            Dark Mode
          </span>
          <button
            onClick={onToggleDarkMode}
            className="w-11 h-6 rounded-full relative transition"
            style={{ background: darkMode ? ROYAL : '#E5E7EB' }}
          >
            <span className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all" style={{ left: darkMode ? 22 : 2 }} />
          </button>
        </div>
        <div className="flex items-center justify-between px-4 py-3.5">
          <button onClick={() => push('notifications')} className="flex items-center gap-2 text-sm text-[var(--ack-text)]">
            <Bell size={16} color="var(--ack-heading)" />
            Notifications
          </button>
          <button
            onClick={() => setNotifOn((v) => !v)}
            className="w-11 h-6 rounded-full relative transition"
            style={{ background: notifOn ? ROYAL : darkMode ? 'var(--ack-border)' : '#E5E7EB' }}
          >
            <span className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all" style={{ left: notifOn ? 22 : 2 }} />
          </button>
        </div>
        <button onClick={() => setShowPwModal(true)} className="w-full flex items-center gap-2 px-4 py-3.5 text-sm text-[var(--ack-text)]">
          <KeyRound size={16} color="var(--ack-heading)" />
          Account Security
        </button>
        {canManageUsers && (
          <button
            onClick={() => setShowUserManagement(true)}
            className="w-full flex items-center gap-2 px-4 py-3.5 text-sm text-[var(--ack-text)]"
          >
            <Shield size={16} color="var(--ack-heading)" />
            User Management
          </button>
        )}
        {canOpenAdminPanel && (
          <button
            onClick={() => push('admin-panel')}
            className="w-full flex items-center justify-between px-4 py-3.5 text-sm text-[var(--ack-text)]"
          >
            <span className="flex items-center gap-2">
              <Shield size={16} style={{ color: profile.role === 'super_admin' ? '#d97706' : '#3b82f6' }} />
              Admin Settings
            </span>
            <ChevronRight size={16} color="var(--ack-muted)" />
          </button>
        )}
        <button onClick={onOpenHistory} className="w-full flex items-center justify-between px-4 py-3.5 text-sm text-[var(--ack-text)]">
          <span className="flex items-center gap-2">
            <BookOpen size={16} color="var(--ack-heading)" />
            History
          </span>
          <ChevronRight size={16} color="var(--ack-muted)" />
        </button>
      </Card>

      <button
        onClick={onSignOut}
        className="w-full py-3 rounded-xl font-semibold text-sm border flex items-center justify-center gap-2"
        style={{ borderColor: DANGER, color: DANGER }}
      >
        <LogOut size={16} /> Logout
      </button>

      {showPwModal && <ChangePasswordModal supabaseClient={supabaseClient} onClose={() => setShowPwModal(false)} />}
      {showEditModal && (
        <EditProfileModal
          profile={profile}
          onClose={() => setShowEditModal(false)}
          onSave={async (patch) => {
            await onUpdateProfile(patch);
            setShowEditModal(false);
          }}
        />
      )}
      {showUserManagement && canManageUsers && (
        <UserManagementPanel
          profiles={profiles}
          userPermissions={userPermissions}
          onCreate={onCreateStaffAccount}
          onResetPassword={onResetParentPassword}
          onDeleteUser={onDeleteUser}
          onUpdatePermissions={onUpdateUserPermissions}
          onClose={() => setShowUserManagement(false)}
        />
      )}
    </div>
  );
}

export function ParentView({
  profile,
  parentLinks,
  students,
  attendance,
  achievements,
  tournaments,
  tournamentSeries,
  tournamentEvents,
  eventRegistrations,
  supabaseClient,
  onSignOut,
  onRedeemLinkingCode,
  onSubmitChildInfoChange,
  onGetMyChangeRequests,
}) {
  const [selectedId, setSelectedId] = React.useState('');
  const [mode, setMode] = React.useState<'child' | 'overview'>('child');
  const [overview, setOverview] = React.useState<AttendanceOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = React.useState(false);
  const [overviewError, setOverviewError] = React.useState('');
  const [showLinkModal, setShowLinkModal] = React.useState(false);

  const linked = React.useMemo(
    () =>
      parentLinks
        .filter((l) => l.parent_id === profile.id)
        .map((l) => students.find((s) => s.id === l.student_id))
        .filter(Boolean),
    [parentLinks, students, profile.id]
  );

  const activeStudent = linked.find((s) => s.id === selectedId) ?? linked[0] ?? null;

  const loadOverview = React.useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError('');
    try {
      const { data, error } = await supabaseClient.rpc('get_attendance_overview');
      if (error) throw error;
      setOverview((data as AttendanceOverview) || null);
    } catch (e) {
      setOverviewError(e instanceof Error ? e.message : 'Could not load the attendance overview.');
    } finally {
      setOverviewLoading(false);
    }
  }, [supabaseClient]);

  React.useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const chartData = React.useMemo(
    () =>
      overview
        ? overview.months
            .slice()
            .reverse()
            .map((m) => ({ month: m.label, rate: m.rate }))
        : [],
    [overview]
  );

  return (
    <div className="min-h-dvh bg-[var(--ack-bg)]">
      <div
        className="flex items-center justify-between gap-3 px-4 py-3 sticky top-0 z-30"
        style={{
          background: 'var(--ack-card)',
          boxShadow: '0 1px 3px rgba(36,84,119,0.06)',
          borderBottom: '1px solid var(--ack-border)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <img src="/logos/crest.png" alt="Ananda College crest" className="w-6 h-6 object-contain shrink-0" draggable={false} />
          <span className="font-bold text-sm truncate" style={{ color: 'var(--ack-heading)' }}>
            Welcome, {profile.name}
          </span>
        </div>
        <button onClick={onSignOut} className="shrink-0" aria-label="Sign out">
          <LogOut size={18} color="var(--ack-muted)" />
        </button>
      </div>

      {linked.length === 0 ? (
        <EmptyState onLinkChild={() => setShowLinkModal(true)} />
      ) : (
        <>
          <div className="flex gap-2 p-4 pb-0 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto">
            {(
              [
                { key: 'child', label: 'My Children' },
                { key: 'overview', label: 'Club Attendance' },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                onClick={() => setMode(t.key)}
                className="flex-1 py-2 rounded-xl text-xs font-semibold transition"
                style={
                  mode === t.key ? { background: ROYAL, color: '#fff' } : { background: 'var(--ack-surface-2)', color: 'var(--ack-muted)' }
                }
              >
                {t.label}
              </button>
            ))}
          </div>

          {mode === 'child' ? (
            <>
              <div className="px-4 sm:px-6 pt-4 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto">
                <ChildSelector
                  children={linked}
                  selectedChild={activeStudent}
                  onSelectChild={(child) => setSelectedId(child.id)}
                  onLinkAnother={onRedeemLinkingCode ? () => setShowLinkModal(true) : undefined}
                />
              </div>

              {activeStudent ? (
                <>
                  <StudentProfilePage
                    student={activeStudent}
                    attendance={attendance}
                    achievements={achievements}
                    tournaments={tournaments}
                    tournamentSeries={tournamentSeries}
                    tournamentEvents={tournamentEvents}
                    eventRegistrations={eventRegistrations}
                    readOnly
                    isLinkedParentChild
                  />
                  {onSubmitChildInfoChange && onGetMyChangeRequests && (
                    <ChangeRequestsPanel
                      student={activeStudent}
                      onSubmitChange={onSubmitChildInfoChange}
                      onGetMyRequests={onGetMyChangeRequests}
                    />
                  )}
                </>
              ) : (
                <p className="p-6 text-sm text-[var(--ack-muted)]">Could not load this child&apos;s details.</p>
              )}
            </>
          ) : (
            <div className="p-4 sm:p-6 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-extrabold" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
                  Club Attendance
                </h2>
                <button
                  onClick={loadOverview}
                  className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg"
                  style={{ background: `${ROYAL}14`, color: ROYAL }}
                >
                  <RefreshCw size={12} /> Refresh
                </button>
              </div>
              <p className="text-xs text-[var(--ack-muted)] mb-4">
                Overall attendance across the whole club — no individual student data is shown.
              </p>

              {overviewLoading && !overview ? (
                <p className="text-sm text-[var(--ack-muted)] text-center py-10">Loading attendance overview…</p>
              ) : overviewError ? (
                <p className="text-sm text-red-500 text-center py-10">{overviewError}</p>
              ) : overview ? (
                <>
                  <Card className="p-5 mb-3 flex flex-col items-center text-center">
                    <ProgressRing percent={overview.rate} size={88} />
                    <p className="text-[11px] text-[var(--ack-muted)] mt-1">Overall club attendance (late = half credit)</p>
                    <div className="grid grid-cols-3 gap-3 w-full mt-4 text-center">
                      <div>
                        <p className="text-lg font-extrabold" style={{ color: SUCCESS }}>
                          {overview.present}
                        </p>
                        <p className="text-[10px] text-[var(--ack-muted)]">Present</p>
                      </div>
                      <div>
                        <p className="text-lg font-extrabold" style={{ color: WARNING }}>
                          {overview.late}
                        </p>
                        <p className="text-[10px] text-[var(--ack-muted)]">Late</p>
                      </div>
                      <div>
                        <p className="text-lg font-extrabold" style={{ color: DANGER }}>
                          {overview.absent}
                        </p>
                        <p className="text-[10px] text-[var(--ack-muted)]">Absent</p>
                      </div>
                    </div>
                    <p className="text-[11px] text-[var(--ack-muted)] mt-3">
                      {overview.total} mark{overview.total === 1 ? '' : 's'} across {overview.students} student
                      {overview.students === 1 ? '' : 's'}
                    </p>
                  </Card>

                  <Card className="p-4 mb-3">
                    <p className="font-bold text-sm mb-3" style={{ color: 'var(--ack-heading)' }}>
                      Today
                    </p>
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="rounded-xl p-3" style={{ background: `${SUCCESS}14` }}>
                        <p className="text-lg font-extrabold" style={{ color: SUCCESS }}>
                          {overview.today.present}
                        </p>
                        <p className="text-[10px] text-[var(--ack-muted)]">Present</p>
                      </div>
                      <div className="rounded-xl p-3" style={{ background: `${WARNING}14` }}>
                        <p className="text-lg font-extrabold" style={{ color: WARNING }}>
                          {overview.today.late}
                        </p>
                        <p className="text-[10px] text-[var(--ack-muted)]">Late</p>
                      </div>
                      <div className="rounded-xl p-3" style={{ background: `${DANGER}14` }}>
                        <p className="text-lg font-extrabold" style={{ color: DANGER }}>
                          {overview.today.absent}
                        </p>
                        <p className="text-[10px] text-[var(--ack-muted)]">Absent</p>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-4">
                    <p className="font-bold text-sm mb-3" style={{ color: 'var(--ack-heading)' }}>
                      Monthly Attendance
                    </p>
                    <div style={{ width: '100%', height: 160 }}>
                      <MiniBarChart data={chartData} labelKey="month" valueKey="rate" color={ROYAL} />
                    </div>
                    {chartData.length === 0 && (
                      <p className="text-xs text-[var(--ack-muted)] text-center py-6">No attendance records yet.</p>
                    )}
                  </Card>
                </>
              ) : null}
            </div>
          )}
        </>
      )}

      {showLinkModal && onRedeemLinkingCode && (
        <LinkChildModal onClose={() => setShowLinkModal(false)} onRedeem={(code) => onRedeemLinkingCode(code, profile.id)} />
      )}
    </div>
  );
}

// ─── Club History ────────────────────────────────────────────────────────────

function YearFormModal({ existing = undefined, onClose, onSave }) {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = React.useState(existing?.year ?? currentYear);
  const [captain, setCaptain] = React.useState(existing?.captain ?? '');
  const [viceCaptain, setViceCaptain] = React.useState(existing?.vice_captain ?? '');
  const [coach, setCoach] = React.useState(existing?.coach ?? '');
  const [assistants, setAssistants] = React.useState(existing?.assistant_coaches ?? '');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  async function submit() {
    setError('');
    if (!year || year < 1900 || year > 2100) {
      setError('Enter a valid year.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        ...(existing ? { id: existing.id } : {}),
        year: Number(year),
        captain: captain.trim() || null,
        vice_captain: viceCaptain.trim() || null,
        coach: coach.trim() || null,
        assistant_coaches: assistants.trim() || null,
      });
      onClose();
    } catch (e) {
      setError(e.message || 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={existing ? 'Edit Year' : 'Add Year'} onClose={onClose}>
      <Field label="Year">
        <input type="number" className={inputCls} value={year} onChange={(e) => setYear(Number(e.target.value))} min={1900} max={2100} />
      </Field>
      <Field label="Captain">
        <input className={inputCls} value={captain} onChange={(e) => setCaptain(e.target.value)} placeholder="Full name" />
      </Field>
      <Field label="Vice Captain">
        <input className={inputCls} value={viceCaptain} onChange={(e) => setViceCaptain(e.target.value)} placeholder="Full name" />
      </Field>
      <Field label="Coach">
        <input className={inputCls} value={coach} onChange={(e) => setCoach(e.target.value)} placeholder="Full name" />
      </Field>
      <Field label="Assistant Coaches">
        <input className={inputCls} value={assistants} onChange={(e) => setAssistants(e.target.value)} placeholder="Name 1, Name 2, …" />
      </Field>
      {error && <p className="text-xs text-red-500 mb-3">{error}</p>}
      <PrimaryButton onClick={submit} disabled={saving} className="w-full">
        {saving ? 'Saving…' : existing ? 'Save Changes' : 'Add Year'}
      </PrimaryButton>
    </Modal>
  );
}

function EntryFormModal({ historyId, section, existing = undefined, onClose, onSave }) {
  const [title, setTitle] = React.useState(existing?.title ?? '');
  const [description, setDescription] = React.useState(existing?.description ?? '');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  const sectionLabel = section === 'achievement' ? 'Achievement' : 'Other';

  async function submit() {
    setError('');
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        ...(existing ? { id: existing.id } : {}),
        history_id: historyId,
        section,
        title: title.trim(),
        description: description.trim() || null,
      });
      onClose();
    } catch (e) {
      setError(e.message || 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={existing ? `Edit ${sectionLabel}` : `Add ${sectionLabel}`} onClose={onClose}>
      <Field label="Title">
        <input
          className={inputCls}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={`e.g. ${section === 'achievement' ? 'Gold Medal – National Championships' : 'New equipment donation'}`}
        />
      </Field>
      <Field label="Description (optional)">
        <textarea
          className={inputCls}
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Additional details…"
          style={{ resize: 'vertical' }}
        />
      </Field>
      {error && <p className="text-xs text-red-500 mb-3">{error}</p>}
      <PrimaryButton onClick={submit} disabled={saving} className="w-full">
        {saving ? 'Saving…' : existing ? 'Save Changes' : `Add ${sectionLabel}`}
      </PrimaryButton>
    </Modal>
  );
}

function HistoryEntryList({ entries, section, historyId, isStaff, onAdd, onEdit, onDelete }) {
  const sectionEntries = entries.filter((e) => e.history_id === historyId && e.section === section);
  const label = section === 'achievement' ? 'Achievements' : 'Other';
  const accentColor = section === 'achievement' ? '#D4AF37' : ROYAL;

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-bold uppercase tracking-wide" style={{ color: accentColor }}>
          {label}
        </p>
        {isStaff && (
          <button
            onClick={onAdd}
            className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full"
            style={{ background: `${accentColor}1A`, color: accentColor }}
          >
            <Plus size={11} /> Add
          </button>
        )}
      </div>
      {sectionEntries.length === 0 ? (
        <p className="text-xs text-[var(--ack-muted)] italic">No {label.toLowerCase()} recorded yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {sectionEntries.map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl p-3 flex items-start justify-between gap-2"
              style={{ background: `${accentColor}0D`, border: `1px solid ${accentColor}22` }}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold" style={{ color: 'var(--ack-heading)' }}>
                  {entry.title}
                </p>
                {entry.description && <p className="text-xs text-[var(--ack-muted)] mt-0.5">{entry.description}</p>}
              </div>
              {isStaff && (
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => onEdit(entry)} className="p-1.5 rounded-lg" style={{ background: `${ROYAL}14`, color: ROYAL }}>
                    <Edit3 size={12} />
                  </button>
                  <button
                    onClick={() => onDelete(entry.id)}
                    className="p-1.5 rounded-lg"
                    style={{ background: `${DANGER}14`, color: DANGER }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ClubHistoryPage({
  clubHistory,
  clubHistoryEntries,
  isStaff,
  onAddYear,
  onUpdateYear,
  onDeleteYear,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
}) {
  const [showYearForm, setShowYearForm] = React.useState(false);
  const [editingYear, setEditingYear] = React.useState(null);
  const [addEntryFor, setAddEntryFor] = React.useState<{ historyId: string; section: string } | null>(null);
  const [editingEntry, setEditingEntry] = React.useState<{
    id: string;
    history_id: string;
    section: string;
    title: string;
    description?: string | null;
  } | null>(null);
  const [expandedYear, setExpandedYear] = React.useState<string | null>(null);
  const [confirmDeleteYear, setConfirmDeleteYear] = React.useState<string | null>(null);

  const sorted = [...clubHistory].sort((a, b) => b.year - a.year);

  // Auto-expand the first (latest) year
  React.useEffect(() => {
    if (expandedYear === null && sorted.length > 0) {
      setExpandedYear(sorted[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandedYear, sorted[0]?.id]);

  return (
    <div className="p-4 sm:p-6 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto pb-24 sm:pb-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-extrabold" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
          Club History
        </h1>
        {isStaff && (
          <button
            onClick={() => {
              setEditingYear(null);
              setShowYearForm(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-white"
            style={{ background: ROYAL }}
          >
            <Plus size={13} /> Add Year
          </button>
        )}
      </div>

      {sorted.length === 0 ? (
        <Card className="p-8 text-center">
          <BookOpen size={32} color="var(--ack-muted)" className="mx-auto mb-3" />
          <p className="text-sm font-semibold" style={{ color: 'var(--ack-heading)' }}>
            No history recorded yet
          </p>
          <p className="text-xs text-[var(--ack-muted)] mt-1">
            {isStaff ? 'Tap "Add Year" to start building the club\'s history.' : "The coaching staff haven't added any history yet."}
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {sorted.map((yr) => {
            const isOpen = expandedYear === yr.id;
            return (
              <Card key={yr.id} className="overflow-hidden">
                {/* Year header */}
                <button
                  className="w-full flex items-center justify-between px-4 py-3.5"
                  onClick={() => setExpandedYear(isOpen ? null : yr.id)}
                >
                  <span className="font-extrabold text-lg" style={{ color: ROYAL, fontFamily: 'Poppins, sans-serif' }}>
                    {yr.year}
                  </span>
                  <div className="flex items-center gap-2">
                    {isStaff && (
                      <>
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingYear(yr);
                            setShowYearForm(true);
                          }}
                          className="p-1.5 rounded-lg"
                          style={{ background: `${ROYAL}14`, color: ROYAL }}
                          role="button"
                        >
                          <Edit3 size={13} />
                        </span>
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteYear(yr.id);
                          }}
                          className="p-1.5 rounded-lg"
                          style={{ background: `${DANGER}14`, color: DANGER }}
                          role="button"
                        >
                          <Trash2 size={13} />
                        </span>
                      </>
                    )}
                    <ChevronRight
                      size={16}
                      color="var(--ack-muted)"
                      style={{ transform: isOpen ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}
                    />
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 border-t border-[var(--ack-border)]">
                    {/* Leadership */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 py-3 mb-3">
                      {[
                        { label: 'Captain', value: yr.captain },
                        { label: 'Vice Captain', value: yr.vice_captain },
                        { label: 'Coach', value: yr.coach },
                        { label: 'Assistant Coaches', value: yr.assistant_coaches },
                      ].map(({ label, value }) => (
                        <div key={label} className="flex flex-col">
                          <span className="text-[10px] font-bold uppercase tracking-wide text-[var(--ack-muted)]">{label}</span>
                          <span className="text-sm font-semibold" style={{ color: 'var(--ack-heading)' }}>
                            {value || <span className="text-[var(--ack-muted)] font-normal italic">—</span>}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Achievements section */}
                    <HistoryEntryList
                      entries={clubHistoryEntries}
                      section="achievement"
                      historyId={yr.id}
                      isStaff={isStaff}
                      onAdd={() => setAddEntryFor({ historyId: yr.id, section: 'achievement' })}
                      onEdit={(e) => setEditingEntry(e)}
                      onDelete={onDeleteEntry}
                    />

                    {/* Other section */}
                    <HistoryEntryList
                      entries={clubHistoryEntries}
                      section="other"
                      historyId={yr.id}
                      isStaff={isStaff}
                      onAdd={() => setAddEntryFor({ historyId: yr.id, section: 'other' })}
                      onEdit={(e) => setEditingEntry(e)}
                      onDelete={onDeleteEntry}
                    />
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Year add/edit modal */}
      {showYearForm && (
        <YearFormModal
          existing={editingYear}
          onClose={() => {
            setShowYearForm(false);
            setEditingYear(null);
          }}
          onSave={editingYear ? onUpdateYear : onAddYear}
        />
      )}

      {/* Year delete confirm */}
      {confirmDeleteYear && (
        <ConfirmDialog
          title="Delete this year's history?"
          message={`This permanently removes the ${
            clubHistory.find((y) => y.id === confirmDeleteYear)?.year ?? ''
          } history record and all its achievements. This cannot be undone.`}
          confirmLabel="Delete"
          onCancel={() => setConfirmDeleteYear(null)}
          onConfirm={async () => {
            await onDeleteYear(confirmDeleteYear);
            setConfirmDeleteYear(null);
          }}
        />
      )}

      {/* Entry add modal */}
      {addEntryFor && (
        <EntryFormModal
          historyId={addEntryFor.historyId}
          section={addEntryFor.section}
          onClose={() => setAddEntryFor(null)}
          onSave={async (entry) => {
            await onAddEntry(entry);
            setAddEntryFor(null);
          }}
        />
      )}

      {/* Entry edit modal */}
      {editingEntry && (
        <EntryFormModal
          historyId={editingEntry.history_id}
          section={editingEntry.section}
          existing={editingEntry}
          onClose={() => setEditingEntry(null)}
          onSave={async (entry) => {
            await onUpdateEntry(entry);
            setEditingEntry(null);
          }}
        />
      )}
    </div>
  );
}

import React from 'react';
import {
  Bell,
  Calendar,
  Edit3,
  Mail,
  Phone,
  KeyRound,
  Moon,
  LogOut,
  Shield,
  Plus,
  Trash2,
  ChevronRight,
  BookOpen,
  Search,
  Trophy,
  X,
  FileText,
  Download,
} from '../icons';
import { Avatar, Card, PrimaryButton, Field, inputCls, Modal, ConfirmDialog, StatCard } from '../components/ui';
import { WEEKDAY_LABELS } from '../lib/attendance';
import { ROYAL, GOLD, DANGER } from '../lib/theme';
import { getErrorMessage } from '../lib/errors';
import { isAdminRole, isStaffRole } from '../lib/permissions';
import { StudentProfilePage } from './/students';
import { UserManagementPanel } from './userManagement';
import { ChangeRequestsPanel, ChildSelector, EmptyState, LinkChildModal } from './parentDashboard';
import { AnnouncementsCard } from './announcements';

export function EditProfileModal({ profile, onClose, onSave, showPosition = true }) {
  const [name, setName] = React.useState(profile.name || '');
  const [position, setPosition] = React.useState(profile.position || '');
  const [phone, setPhone] = React.useState(profile.phone || '');
  const [photo, setPhoto] = React.useState(profile.avatar_url || '');
  const [saving, setSaving] = React.useState(false);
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
    setError('');
    if (!name.trim()) {
      setError('Name is required.');
      return;
    }
    setSaving(true);
    try {
      const patch = showPosition
        ? { name: name.trim(), position: position.trim(), phone: phone.trim(), avatar_url: photo }
        : { name: name.trim(), phone: phone.trim(), avatar_url: photo };
      await onSave(patch);
    } catch (e) {
      setError(getErrorMessage(e, 'Could not save profile.'));
    } finally {
      setSaving(false);
    }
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
      {showPosition && (
        <Field label="Position / title">
          <input
            className={inputCls}
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            placeholder="e.g. Head Coach, Assistant Coach, Captain"
          />
        </Field>
      )}
      <Field label="Phone">
        <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 077 123 4567" />
      </Field>
      {error && (
        <p className="text-xs font-medium mb-3" style={{ color: DANGER }}>
          {error}
        </p>
      )}
      <PrimaryButton onClick={submit} disabled={saving} className="w-full">
        {saving ? 'Saving…' : 'Save Profile'}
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
  onExportBackup = undefined,
}) {
  const [notifOn, setNotifOn] = React.useState(true);
  const [showPwModal, setShowPwModal] = React.useState(false);
  const [showEditModal, setShowEditModal] = React.useState(false);
  const [showUserManagement, setShowUserManagement] = React.useState(false);

  const canManageUsers = isStaffRole(profile.role);
  const canOpenAdminPanel = isAdminRole(profile.role);

  function roleLabel(role: string): string {
    if (role === 'captain' || role === 'admin' || role === 'super_admin') return 'Captain';
    if (role === 'vice_captain') return 'Vice Captain';
    if (role === 'senior_player') return 'Senior Player';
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
            background: ['captain', 'admin', 'super_admin'].includes(profile.role) ? '#fbbf2420' : `${ROYAL}1A`,
            color: ['captain', 'admin', 'super_admin'].includes(profile.role) ? '#b45309' : ROYAL,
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
        {canManageUsers && !canOpenAdminPanel && (
          <button
            onClick={() => setShowUserManagement(true)}
            className="w-full flex items-center gap-2 px-4 py-3.5 text-sm text-[var(--ack-text)]"
          >
            <Shield size={16} color="var(--ack-heading)" />
            Staff &amp; Permissions
          </button>
        )}
        {canOpenAdminPanel && (
          <button
            onClick={() => push('admin-panel')}
            className="w-full flex items-center justify-between px-4 py-3.5 text-sm text-[var(--ack-text)]"
          >
            <span className="flex items-center gap-2">
              <Shield size={16} style={{ color: '#d97706' }} />
              Captain Panel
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
        {canOpenAdminPanel && onExportBackup && (
          <button
            type="button"
            onClick={onExportBackup}
            className="w-full flex items-center justify-between px-4 py-3.5 text-sm text-[var(--ack-text)]"
          >
            <span className="flex items-center gap-2">
              <Download size={16} color={ROYAL} />
              Download Data Backup (JSON)
            </span>
            <ChevronRight size={16} color="var(--ack-muted)" />
          </button>
        )}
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
  userEmail = '',
  parentLinks,
  students,
  attendance,
  achievements,
  tournaments,
  tournamentSeries,
  tournamentEvents,
  eventRegistrations,
  sessions = [],
  announcements = [],
  beltPromotions = [],
  darkMode = false,
  onToggleDarkMode = undefined,
  onUpdateProfile = undefined,
  supabaseClient: _supabaseClient,
  onSignOut,
  onRedeemLinkingCode,
  onSubmitChildInfoChange,
  onGetMyChangeRequests,
}) {
  const [selectedId, setSelectedId] = React.useState('');
  const [showLinkModal, setShowLinkModal] = React.useState(false);
  const [showEditDetailsModal, setShowEditDetailsModal] = React.useState(false);
  const [showParentProfile, setShowParentProfile] = React.useState(false);
  const [showEditParentProfile, setShowEditParentProfile] = React.useState(false);
  const [showParentPwModal, setShowParentPwModal] = React.useState(false);

  const linked = React.useMemo(
    () =>
      parentLinks
        .filter((l) => l.parent_id === profile.id)
        .map((l) => students.find((s) => s.id === l.student_id))
        .filter(Boolean),
    [parentLinks, students, profile.id]
  );

  const activeStudent = linked.find((s) => s.id === selectedId) ?? linked[0] ?? null;

  return (
    <div className="min-h-dvh bg-[var(--ack-bg)]">
      <header
        className="sticky top-0 z-30 border-b border-[var(--ack-glass-border)] backdrop-blur-xl"
        style={{
          background: 'var(--ack-glass-bg)',
          boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
          WebkitBackdropFilter: 'blur(16px)',
        }}
      >
        <div className="max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto flex items-center justify-between gap-3 px-4 sm:px-6 py-3">
          <button
            type="button"
            onClick={() => setShowParentProfile(true)}
            className="flex items-center gap-2.5 min-w-0 text-left rounded-xl py-0.5 pr-2 -ml-1 pl-1 hover:bg-[var(--ack-surface-2)] transition active:scale-[0.98]"
            aria-label="Open parent profile"
          >
            <Avatar name={profile.name || userEmail || 'Parent'} photo={profile.avatar_url} size={34} />
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--ack-primary)' }}>
                Parent Profile
              </p>
              <p
                className="font-bold text-sm truncate leading-tight"
                style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}
              >
                {profile.name || 'Welcome'}
              </p>
            </div>
          </button>
          <div className="flex items-center gap-2 shrink-0">
            {onRedeemLinkingCode && (
              <button
                type="button"
                onClick={() => setShowLinkModal(true)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95"
                style={{ background: `${ROYAL}1A`, color: 'var(--ack-primary)' }}
              >
                <Plus size={13} /> Link Child
              </button>
            )}
            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="w-8 h-8 rounded-xl flex items-center justify-center transition hover:bg-[var(--ack-surface-2)] shrink-0 active:scale-95"
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-pressed={darkMode}
                title={darkMode ? 'Light mode' : 'Dark mode'}
              >
                <Moon size={16} color={darkMode ? '#FBBF24' : 'var(--ack-muted)'} />
              </button>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="w-8 h-8 rounded-xl flex items-center justify-center transition hover:bg-[var(--ack-surface-2)] shrink-0"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={16} color="var(--ack-muted)" />
            </button>
          </div>
        </div>
      </header>

      {linked.length === 0 ? (
        <EmptyState onLinkChild={() => setShowLinkModal(true)} />
      ) : (
        <div className="pb-12">
          {linked.length > 1 && (
            <div className="px-4 sm:px-6 pt-4 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto">
              <ChildSelector
                children={linked}
                selectedChild={activeStudent}
                onSelectChild={(child) => setSelectedId(child.id)}
                onLinkAnother={onRedeemLinkingCode ? () => setShowLinkModal(true) : undefined}
              />
            </div>
          )}

          {activeStudent ? (
            <>
              {announcements.length > 0 && (
                <div className="px-4 sm:px-6 pt-4 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto">
                  <AnnouncementsCard announcements={announcements} />
                </div>
              )}
              {sessions.length > 0 && (
                <div className="px-4 sm:px-6 pt-4 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto">
                  <Card className="p-4">
                    <div className="flex items-center gap-2 mb-2.5">
                      <Calendar size={15} color={ROYAL} />
                      <p className="text-sm font-bold" style={{ color: 'var(--ack-heading)' }}>
                        Practice Schedule
                      </p>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {sessions.map((sess) => {
                        const dayText = Array.isArray(sess.days)
                          ? sess.days
                              .slice()
                              .sort((a, b) => a - b)
                              .map((d) => WEEKDAY_LABELS[d] || d)
                              .join(' · ')
                          : '';
                        return (
                          <div
                            key={sess.id}
                            className="rounded-xl px-3 py-2.5 bg-[var(--ack-surface-2)] flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate" style={{ color: 'var(--ack-heading)' }}>
                                {sess.name}
                              </p>
                              <p className="text-[11px] text-[var(--ack-muted)] truncate">{dayText || 'Schedule TBD'}</p>
                            </div>
                            <span
                              className="text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 tabular-nums"
                              style={{ background: `${ROYAL}14`, color: ROYAL }}
                            >
                              {sess.time}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                </div>
              )}
              <StudentProfilePage
                student={activeStudent}
                attendance={attendance}
                achievements={achievements}
                tournaments={tournaments}
                tournamentSeries={tournamentSeries}
                tournamentEvents={tournamentEvents}
                eventRegistrations={eventRegistrations}
                beltPromotions={beltPromotions}
                readOnly
                isLinkedParentChild
                onEditDetails={onSubmitChildInfoChange && onGetMyChangeRequests ? () => setShowEditDetailsModal(true) : undefined}
              />
            </>
          ) : (
            <p className="p-6 text-sm text-[var(--ack-muted)]">Could not load this child&apos;s details.</p>
          )}
        </div>
      )}

      {showEditDetailsModal && activeStudent && onSubmitChildInfoChange && onGetMyChangeRequests && (
        <Modal title="Edit Child Details" onClose={() => setShowEditDetailsModal(false)} wide>
          <ChangeRequestsPanel student={activeStudent} onSubmitChange={onSubmitChildInfoChange} onGetMyRequests={onGetMyChangeRequests} />
        </Modal>
      )}

      {showLinkModal && onRedeemLinkingCode && (
        <LinkChildModal onClose={() => setShowLinkModal(false)} onRedeem={(code) => onRedeemLinkingCode(code, profile.id)} />
      )}

      {showParentProfile && (
        <Modal title="Parent Profile" onClose={() => setShowParentProfile(false)}>
          <div className="flex flex-col items-center text-center mb-4">
            <Avatar name={profile.name || userEmail || 'Parent'} photo={profile.avatar_url} size={76} />
            <p className="text-base font-extrabold mt-3" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
              {profile.name || 'Parent Account'}
            </p>
            <p className="text-xs text-[var(--ack-muted)]">Parent / Guardian</p>
          </div>
          <div className="rounded-xl border border-[var(--ack-border)] divide-y divide-[var(--ack-border)] mb-4 overflow-hidden">
            <div className="px-3.5 py-2.5 flex items-center gap-2.5 text-xs">
              <Mail size={14} color="var(--ack-muted)" className="shrink-0" />
              <span className="truncate" style={{ color: 'var(--ack-text)' }}>
                {userEmail || '—'}
              </span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center gap-2.5 text-xs">
              <Phone size={14} color="var(--ack-muted)" className="shrink-0" />
              <span className="truncate" style={{ color: 'var(--ack-text)' }}>
                {profile.phone || 'No phone number added'}
              </span>
            </div>
          </div>
          <div className="space-y-2">
            {onUpdateProfile && (
              <PrimaryButton
                onClick={() => {
                  setShowParentProfile(false);
                  setShowEditParentProfile(true);
                }}
                className="w-full"
              >
                <Edit3 size={14} /> Edit Name &amp; Contact
              </PrimaryButton>
            )}
            <button
              type="button"
              onClick={() => {
                setShowParentProfile(false);
                setShowParentPwModal(true);
              }}
              className="w-full min-h-[44px] py-2.5 rounded-xl text-sm font-semibold border border-[var(--ack-border)] flex items-center justify-center gap-2 transition active:scale-[0.98]"
              style={{ color: 'var(--ack-heading)' }}
            >
              <KeyRound size={14} /> Change Password
            </button>
          </div>
        </Modal>
      )}

      {showEditParentProfile && onUpdateProfile && (
        <EditProfileModal
          profile={profile}
          showPosition={false}
          onClose={() => setShowEditParentProfile(false)}
          onSave={async (patch) => {
            await onUpdateProfile(patch);
            setShowEditParentProfile(false);
          }}
        />
      )}

      {showParentPwModal && <ChangePasswordModal supabaseClient={_supabaseClient} onClose={() => setShowParentPwModal(false)} />}
    </div>
  );
}

// ─── Club History ────────────────────────────────────────────────────────────

type HistorySection = 'achievement' | 'other';
type HistoryFilter = 'all' | HistorySection;

interface HistoryEntry {
  id: string;
  history_id: string;
  section: string;
  title: string;
  description?: string | null;
}

const HISTORY_FILTERS: { id: HistoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'achievement', label: 'Achievements' },
  { id: 'other', label: 'Other' },
];

export function splitNames(value?: string | null): string[] {
  if (!value || typeof value !== 'string') return [];
  return value
    .split(/\s*(?:,|&|\n)\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function joinNames(names: string[]): string | null {
  const parts = names.map((n) => (typeof n === 'string' ? n.trim() : '')).filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : null;
}

export function splitCaptains(value?: string | null): [string, string] {
  const parts = splitNames(value);
  return [parts[0] || '', parts.slice(1).join(', ') || ''];
}

export function joinCaptains(captain1: string, captain2: string): string | null {
  return joinNames([captain1, captain2]);
}

export interface LeaderEntry {
  name: string;
  contact: string;
}

export function parseLeaderEntry(raw?: string | null): LeaderEntry {
  if (!raw || typeof raw !== 'string') return { name: '', contact: '' };
  const trimmed = raw.trim();
  const match = trimmed.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  if (match && match[1].trim()) {
    return { name: match[1].trim(), contact: match[2].trim() };
  }
  return { name: trimmed, contact: '' };
}

export function formatLeaderEntry(entry: LeaderEntry): string {
  const name = (entry?.name || '').trim();
  const contact = (entry?.contact || '').trim();
  if (!name) return '';
  return contact ? `${name} (${contact})` : name;
}

function parseLeaderList(value?: string | null): LeaderEntry[] {
  return splitNames(value).map(parseLeaderEntry);
}

function joinLeaderList(entries: LeaderEntry[]): string | null {
  const parts = entries.map(formatLeaderEntry).filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : null;
}

function isPhoneLike(contact: string): boolean {
  return /^[+\d][\d\s()-]{6,}$/.test(contact.trim());
}

function LeaderDisplay({ entries }: { entries: LeaderEntry[] }) {
  if (entries.length === 0) {
    return <span className="text-sm text-[var(--ack-muted)] font-normal italic">—</span>;
  }
  return (
    <div className="space-y-1.5 mt-0.5">
      {entries.map((entry, idx) => (
        <div key={idx} className="min-w-0">
          <p className="text-sm font-semibold break-words leading-snug" style={{ color: 'var(--ack-heading)' }}>
            {entry.name}
          </p>
          {entry.contact &&
            (isPhoneLike(entry.contact) ? (
              <a
                href={`tel:${entry.contact.replace(/[^\d+]/g, '')}`}
                className="inline-flex items-center gap-1 text-[11px] font-medium hover:underline break-all"
                style={{ color: ROYAL }}
              >
                <Phone size={10} /> {entry.contact}
              </a>
            ) : (
              <p className="text-[11px] text-[var(--ack-muted)] break-all">{entry.contact}</p>
            ))}
        </div>
      ))}
    </div>
  );
}

function DynamicLeaderListField({
  label,
  singularLabel,
  values,
  onChange,
}: {
  label: string;
  singularLabel: string;
  values: LeaderEntry[];
  onChange: (next: LeaderEntry[]) => void;
}) {
  function updateAt(index: number, patch: Partial<LeaderEntry>) {
    onChange(values.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }
  function addField() {
    onChange([...values, { name: '', contact: '' }]);
  }
  function removeAt(index: number) {
    onChange(values.length <= 1 ? [{ name: '', contact: '' }] : values.filter((_, i) => i !== index));
  }

  return (
    <div className="mb-3">
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-semibold text-[var(--ack-muted)]">{label}</label>
        <button
          type="button"
          onClick={addField}
          className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full transition active:scale-95"
          style={{ background: `${ROYAL}14`, color: ROYAL }}
        >
          <Plus size={11} /> Add another
        </button>
      </div>
      <div className="space-y-2">
        {values.map((val, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0">
              <input
                className={inputCls}
                value={val.name}
                onChange={(e) => updateAt(idx, { name: e.target.value })}
                placeholder={values.length > 1 ? `${singularLabel} ${idx + 1} name` : 'Full name'}
              />
              <input
                className={inputCls}
                value={val.contact}
                onChange={(e) => updateAt(idx, { contact: e.target.value })}
                placeholder="Contact (phone / email)"
              />
            </div>
            {values.length > 1 && (
              <button
                type="button"
                onClick={() => removeAt(idx)}
                aria-label={`Remove ${singularLabel.toLowerCase()} ${idx + 1}`}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg shrink-0 transition active:scale-95"
                style={{ background: `${DANGER}14`, color: DANGER }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function YearFormModal({ existing = undefined, existingYears = [], onClose, onSave }) {
  const currentYear = new Date().getFullYear();
  const [initialC1, initialC2] = React.useMemo(() => {
    const parts = parseLeaderList(existing?.captain);
    return [parts[0] || { name: '', contact: '' }, parts[1] || { name: '', contact: '' }];
  }, [existing?.captain]);
  const initialVCs = React.useMemo(() => {
    const parsed = parseLeaderList(existing?.vice_captain);
    return parsed.length > 0 ? parsed : [{ name: '', contact: '' }];
  }, [existing?.vice_captain]);
  const initialAssistants = React.useMemo(() => {
    const parsed = parseLeaderList(existing?.assistant_coaches);
    return parsed.length > 0 ? parsed : [{ name: '', contact: '' }];
  }, [existing?.assistant_coaches]);
  const [year, setYear] = React.useState(String(existing?.year ?? currentYear));
  const [captain1, setCaptain1] = React.useState<LeaderEntry>(initialC1);
  const [captain2, setCaptain2] = React.useState<LeaderEntry>(initialC2);
  const [viceCaptains, setViceCaptains] = React.useState<LeaderEntry[]>(initialVCs);
  const [coach, setCoach] = React.useState(existing?.coach ?? '');
  const [assistants, setAssistants] = React.useState<LeaderEntry[]>(initialAssistants);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  async function submit() {
    setError('');
    const numYear = Number(year.trim());
    if (!year.trim() || !Number.isInteger(numYear) || numYear < 1900 || numYear > 2100) {
      setError('Enter a valid year between 1900 and 2100.');
      return;
    }
    const isDuplicate = existingYears.some((y) => y === numYear && (!existing || existing.year !== numYear));
    if (isDuplicate) {
      setError(`A history record for ${numYear} already exists.`);
      return;
    }
    setSaving(true);
    try {
      await onSave({
        ...(existing ? { id: existing.id } : {}),
        year: numYear,
        captain: joinLeaderList([captain1, captain2]),
        vice_captain: joinLeaderList(viceCaptains),
        coach: coach.trim() || null,
        assistant_coaches: joinLeaderList(assistants),
      });
      onClose();
    } catch (e) {
      setError(getErrorMessage(e, 'Could not save year record.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={existing ? `Edit ${existing.year}` : 'Add Year'} onClose={onClose}>
      <Field label="Year">
        <input type="number" className={inputCls} value={year} onChange={(e) => setYear(e.target.value)} min={1900} max={2100} autoFocus />
      </Field>
      <div className="mb-3 space-y-2">
        <label className="block text-xs font-semibold text-[var(--ack-muted)]">Captain 1</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            className={inputCls}
            value={captain1.name}
            onChange={(e) => setCaptain1((p) => ({ ...p, name: e.target.value }))}
            placeholder="Full name"
          />
          <input
            className={inputCls}
            value={captain1.contact}
            onChange={(e) => setCaptain1((p) => ({ ...p, contact: e.target.value }))}
            placeholder="Contact (phone / email)"
          />
        </div>
      </div>
      <div className="mb-3 space-y-2">
        <label className="block text-xs font-semibold text-[var(--ack-muted)]">Captain 2</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            className={inputCls}
            value={captain2.name}
            onChange={(e) => setCaptain2((p) => ({ ...p, name: e.target.value }))}
            placeholder="Full name"
          />
          <input
            className={inputCls}
            value={captain2.contact}
            onChange={(e) => setCaptain2((p) => ({ ...p, contact: e.target.value }))}
            placeholder="Contact (phone / email)"
          />
        </div>
      </div>
      <DynamicLeaderListField label="Vice Captain(s)" singularLabel="Vice Captain" values={viceCaptains} onChange={setViceCaptains} />
      <Field label="Coach">
        <input className={inputCls} value={coach} onChange={(e) => setCoach(e.target.value)} placeholder="Full name" />
      </Field>
      <DynamicLeaderListField label="Assistant Coach(es)" singularLabel="Assistant Coach" values={assistants} onChange={setAssistants} />
      {error && (
        <p className="text-xs font-medium mb-3" style={{ color: DANGER }}>
          {error}
        </p>
      )}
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

  const sectionLabel = section === 'achievement' ? 'Achievement' : 'Milestone / Note';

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
      setError(getErrorMessage(e, `Could not save ${sectionLabel.toLowerCase()}.`));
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
          autoFocus
        />
      </Field>
      <Field label="Details (optional)">
        <textarea
          className={inputCls}
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Additional context or notes…"
          style={{ resize: 'vertical' }}
        />
      </Field>
      {error && (
        <p className="text-xs font-medium mb-3" style={{ color: DANGER }}>
          {error}
        </p>
      )}
      <PrimaryButton onClick={submit} disabled={saving} className="w-full">
        {saving ? 'Saving…' : existing ? 'Save Changes' : `Add ${sectionLabel}`}
      </PrimaryButton>
    </Modal>
  );
}

function HistoryEntryList({ entries, section, isStaff, onAdd, onEdit, onRequestDelete }) {
  const isAchievement = section === 'achievement';
  const label = isAchievement ? 'Achievements' : 'Milestones & Other';
  const accentColor = isAchievement ? GOLD : ROYAL;

  return (
    <div className="mb-4 last:mb-0">
      <div className="flex items-center justify-between mb-2">
        <p className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: accentColor }}>
          {isAchievement ? <Trophy size={12} color={accentColor} /> : <FileText size={12} color={accentColor} />}
          {label}
          <span className="text-[var(--ack-muted)] font-semibold tabular-nums">({entries.length})</span>
        </p>
        {isStaff && (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full transition active:scale-95"
            style={{ background: `${accentColor}1A`, color: accentColor }}
          >
            <Plus size={11} /> Add
          </button>
        )}
      </div>
      {entries.length === 0 ? (
        <p className="text-xs text-[var(--ack-muted)] italic py-1">No {label.toLowerCase()} recorded yet.</p>
      ) : (
        <div className="divide-y divide-[var(--ack-border)] rounded-xl border border-[var(--ack-border)] overflow-hidden">
          {entries.map((entry) => (
            <div key={entry.id} className="px-3.5 py-2.5 flex items-start justify-between gap-2" style={{ background: 'var(--ack-card)' }}>
              <div className="flex items-start gap-2.5 flex-1 min-w-0">
                <span className="w-1.5 h-1.5 rounded-full mt-2 shrink-0" style={{ background: accentColor }} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug" style={{ color: 'var(--ack-heading)' }}>
                    {entry.title}
                  </p>
                  {entry.description && (
                    <p className="text-xs text-[var(--ack-muted)] mt-0.5 leading-relaxed whitespace-pre-line">{entry.description}</p>
                  )}
                </div>
              </div>
              {isStaff && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEdit(entry)}
                    aria-label={`Edit ${entry.title}`}
                    className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg transition active:scale-95"
                    style={{ background: `${ROYAL}14`, color: ROYAL }}
                  >
                    <Edit3 size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDelete(entry)}
                    aria-label={`Delete ${entry.title}`}
                    className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg transition active:scale-95"
                    style={{ background: `${DANGER}14`, color: DANGER }}
                  >
                    <Trash2 size={13} />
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
  const [search, setSearch] = React.useState('');
  const [sectionFilter, setSectionFilter] = React.useState<HistoryFilter>('all');
  const [showYearForm, setShowYearForm] = React.useState(false);
  const [editingYear, setEditingYear] = React.useState(null);
  const [addEntryFor, setAddEntryFor] = React.useState<{ historyId: string; section: HistorySection } | null>(null);
  const [editingEntry, setEditingEntry] = React.useState<HistoryEntry | null>(null);
  const [expandedIds, setExpandedIds] = React.useState<Record<string, boolean>>({});
  const [hasInitializedExpand, setHasInitializedExpand] = React.useState(false);
  const [confirmDeleteYear, setConfirmDeleteYear] = React.useState<string | null>(null);
  const [confirmDeleteEntry, setConfirmDeleteEntry] = React.useState<HistoryEntry | null>(null);
  const [actionError, setActionError] = React.useState('');

  const sorted = React.useMemo(() => [...clubHistory].sort((a, b) => b.year - a.year), [clubHistory]);
  const existingYears = React.useMemo(() => clubHistory.map((y) => Number(y.year)), [clubHistory]);
  const latestYearId = sorted[0]?.id ?? null;

  const entriesByYear = React.useMemo(() => {
    const map = new Map<string, HistoryEntry[]>();
    clubHistoryEntries.forEach((e) => {
      if (!e?.history_id) return;
      const list = map.get(e.history_id);
      if (list) list.push(e);
      else map.set(e.history_id, [e]);
    });
    return map;
  }, [clubHistoryEntries]);

  const totals = React.useMemo(() => {
    let achievements = 0;
    let notes = 0;
    clubHistoryEntries.forEach((e) => {
      if (e.section === 'achievement') achievements++;
      else notes++;
    });
    return { years: sorted.length, achievements, notes };
  }, [sorted.length, clubHistoryEntries]);

  // Auto-expand the latest year once on initial load.
  React.useEffect(() => {
    if (!hasInitializedExpand && sorted.length > 0) {
      setExpandedIds({ [sorted[0].id]: true });
      setHasInitializedExpand(true);
    }
  }, [hasInitializedExpand, sorted]);

  const query = search.trim().toLowerCase();

  const filteredYears = React.useMemo(() => {
    return sorted
      .map((yr) => {
        const allEntries = entriesByYear.get(yr.id) || [];
        const sectionMatched = sectionFilter === 'all' ? allEntries : allEntries.filter((e) => e.section === sectionFilter);
        if (!query) {
          const visible = sectionFilter === 'all' || sectionMatched.length > 0;
          return visible ? { yr, entries: sectionMatched, allCount: allEntries.length } : null;
        }
        const leaderText = [String(yr.year ?? ''), yr.captain, yr.vice_captain, yr.coach, yr.assistant_coaches]
          .filter((v) => typeof v === 'string' && v.trim().length > 0)
          .join(' ')
          .toLowerCase();
        const leaderMatches = leaderText.includes(query);
        const matchingEntries = sectionMatched.filter(
          (e) =>
            (typeof e.title === 'string' && e.title.toLowerCase().includes(query)) ||
            (typeof e.description === 'string' && e.description.toLowerCase().includes(query))
        );
        if (!leaderMatches && matchingEntries.length === 0) return null;
        return {
          yr,
          entries: matchingEntries.length > 0 ? matchingEntries : sectionMatched,
          allCount: allEntries.length,
        };
      })
      .filter((item): item is { yr: (typeof sorted)[number]; entries: HistoryEntry[]; allCount: number } => item !== null);
  }, [sorted, entriesByYear, sectionFilter, query]);

  const forceExpand = Boolean(query) || sectionFilter !== 'all';
  const allExpanded = filteredYears.length > 0 && filteredYears.every((item) => expandedIds[item.yr.id]);

  function toggleYear(id: string) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleAll() {
    if (allExpanded) {
      setExpandedIds({});
    } else {
      const next: Record<string, boolean> = {};
      filteredYears.forEach((item) => {
        next[item.yr.id] = true;
      });
      setExpandedIds(next);
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto pb-24 sm:pb-8 space-y-4">
      {/* Top action & filter bar (title lives in GlassHeader) */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search size={14} color="var(--ack-muted)" className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search year, captain, coach, achievement…"
            aria-label="Search club history"
            className="w-full pl-9 pr-8 py-2 rounded-xl text-xs sm:text-sm border border-[var(--ack-border)] bg-[var(--ack-card)] focus:outline-none focus:ring-2 focus:ring-[var(--ack-royal,#245477)]/30"
            style={{ color: 'var(--ack-heading)' }}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full text-[var(--ack-muted)] hover:bg-[var(--ack-surface-2)]"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <div
            className="inline-flex items-center gap-0.5 p-1 rounded-xl"
            style={{ background: 'var(--ack-surface-2)' }}
            role="tablist"
            aria-label="Filter history entries"
          >
            {HISTORY_FILTERS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={sectionFilter === opt.id}
                onClick={() => setSectionFilter(opt.id)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition active:scale-95"
                style={sectionFilter === opt.id ? { background: ROYAL, color: '#fff' } : { color: 'var(--ack-muted)' }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {isStaff && (
            <button
              type="button"
              onClick={() => {
                setEditingYear(null);
                setShowYearForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white whitespace-nowrap shrink-0 transition active:scale-95"
              style={{ background: ROYAL }}
            >
              <Plus size={14} /> Add Year
            </button>
          )}
        </div>
      </div>

      {/* Compact Summary Strip */}
      {sorted.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <StatCard icon={Calendar} label="Years" value={totals.years} tint={ROYAL} />
          <StatCard icon={Trophy} label="Achievements" value={totals.achievements} tint={GOLD} />
          <StatCard icon={FileText} label="Other Notes" value={totals.notes} tint={ROYAL} />
        </div>
      )}

      {actionError && (
        <div
          className="rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-center justify-between gap-2"
          style={{ background: `${DANGER}14`, color: DANGER, border: `1px solid ${DANGER}33` }}
        >
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError('')} aria-label="Dismiss error" className="p-0.5">
            <X size={13} />
          </button>
        </div>
      )}

      {/* Expand/Collapse all control */}
      {filteredYears.length > 1 && !forceExpand && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={toggleAll}
            className="text-[11px] font-bold px-2 py-1 rounded-lg transition hover:underline"
            style={{ color: ROYAL }}
          >
            {allExpanded ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      )}

      {sorted.length === 0 ? (
        <Card className="p-8 text-center">
          <BookOpen size={32} color="var(--ack-muted)" className="mx-auto mb-3" />
          <p className="text-sm font-semibold" style={{ color: 'var(--ack-heading)' }}>
            No history recorded yet
          </p>
          <p className="text-xs text-[var(--ack-muted)] mt-1">
            {isStaff ? 'Tap "Add Year" to start building the club archive.' : "The coaching staff haven't added any history yet."}
          </p>
        </Card>
      ) : filteredYears.length === 0 ? (
        <Card className="p-8 text-center">
          <Search size={28} color="var(--ack-muted)" className="mx-auto mb-2.5" />
          <p className="text-sm font-semibold" style={{ color: 'var(--ack-heading)' }}>
            No matching history records
          </p>
          <p className="text-xs text-[var(--ack-muted)] mt-1">Try a different keyword or switch the filter back to All.</p>
          {(search || sectionFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSectionFilter('all');
              }}
              className="mt-3 text-xs font-bold px-3 py-1.5 rounded-full"
              style={{ background: `${ROYAL}14`, color: ROYAL }}
            >
              Clear filters
            </button>
          )}
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredYears.map(({ yr, entries, allCount }) => {
            const isOpen = forceExpand || Boolean(expandedIds[yr.id]);
            const isLatest = yr.id === latestYearId;
            const captains = parseLeaderList(yr.captain);
            const viceCaptainEntries = parseLeaderList(yr.vice_captain);
            const assistantEntries = parseLeaderList(yr.assistant_coaches);
            const captainLabel = captains
              .slice(0, 2)
              .map((c) => c.name)
              .filter(Boolean)
              .join(' & ');
            const summaryLeaders = [captainLabel && `Capt. ${captainLabel}`, yr.coach && `Coach ${yr.coach}`].filter(Boolean).join(' · ');
            const achEntries = entries.filter((e) => e.section === 'achievement');
            const otherEntries = entries.filter((e) => e.section === 'other');

            return (
              <Card key={yr.id} className="overflow-hidden">
                {/* Accessible header row (no nested interactive elements) */}
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleYear(yr.id)}
                    className="flex-1 min-w-0 flex items-center gap-3 text-left py-0.5"
                  >
                    <ChevronRight
                      size={16}
                      color="var(--ack-muted)"
                      className="shrink-0"
                      style={{ transform: isOpen ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-lg leading-none" style={{ color: ROYAL, fontFamily: 'Poppins, sans-serif' }}>
                          {yr.year}
                        </span>
                        {isLatest && (
                          <span
                            className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full"
                            style={{ background: `${GOLD}24`, color: 'var(--ack-heading)' }}
                          >
                            Latest
                          </span>
                        )}
                        <span
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-full tabular-nums"
                          style={{ background: 'var(--ack-surface-2)', color: 'var(--ack-muted)' }}
                        >
                          {allCount} {allCount === 1 ? 'entry' : 'entries'}
                        </span>
                      </div>
                      {summaryLeaders && <p className="text-xs text-[var(--ack-muted)] truncate mt-1">{summaryLeaders}</p>}
                    </div>
                  </button>

                  {isStaff && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingYear(yr);
                          setShowYearForm(true);
                        }}
                        aria-label={`Edit ${yr.year} leadership`}
                        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg transition active:scale-95"
                        style={{ background: `${ROYAL}14`, color: ROYAL }}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteYear(yr.id)}
                        aria-label={`Delete ${yr.year} history`}
                        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg transition active:scale-95"
                        style={{ background: `${DANGER}14`, color: DANGER }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {isOpen && (
                  <div className="px-4 pb-4 pt-3 border-t border-[var(--ack-border)]">
                    {/* Leadership grid */}
                    <div
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-3.5 rounded-xl mb-4"
                      style={{ background: 'var(--ack-surface-2)' }}
                    >
                      {[
                        { label: 'Captain 1', entries: captains[0] ? [captains[0]] : [] },
                        { label: 'Captain 2', entries: captains[1] ? [captains[1]] : [] },
                        { label: viceCaptainEntries.length > 1 ? 'Vice Captains' : 'Vice Captain', entries: viceCaptainEntries },
                        { label: 'Coach', entries: yr.coach ? [parseLeaderEntry(yr.coach)] : [] },
                        { label: assistantEntries.length > 1 ? 'Assistant Coaches' : 'Assistant Coach', entries: assistantEntries },
                      ].map(({ label, entries: list }) => (
                        <div key={label} className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--ack-muted)]">{label}</p>
                          <LeaderDisplay entries={list} />
                        </div>
                      ))}
                    </div>

                    {sectionFilter !== 'other' && (
                      <HistoryEntryList
                        entries={achEntries}
                        section="achievement"
                        isStaff={isStaff}
                        onAdd={() => setAddEntryFor({ historyId: yr.id, section: 'achievement' })}
                        onEdit={(e) => setEditingEntry(e)}
                        onRequestDelete={(e) => setConfirmDeleteEntry(e)}
                      />
                    )}

                    {sectionFilter !== 'achievement' && (
                      <HistoryEntryList
                        entries={otherEntries}
                        section="other"
                        isStaff={isStaff}
                        onAdd={() => setAddEntryFor({ historyId: yr.id, section: 'other' })}
                        onEdit={(e) => setEditingEntry(e)}
                        onRequestDelete={(e) => setConfirmDeleteEntry(e)}
                      />
                    )}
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
          existingYears={existingYears}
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
          } history record and all its entries. This cannot be undone.`}
          confirmLabel="Delete"
          onCancel={() => setConfirmDeleteYear(null)}
          onConfirm={async () => {
            setActionError('');
            try {
              await onDeleteYear(confirmDeleteYear);
            } catch (e) {
              setActionError(getErrorMessage(e, 'Could not delete year record.'));
            } finally {
              setConfirmDeleteYear(null);
            }
          }}
        />
      )}

      {/* Entry delete confirm */}
      {confirmDeleteEntry && (
        <ConfirmDialog
          title="Delete this entry?"
          message={`This permanently removes "${confirmDeleteEntry.title}". This cannot be undone.`}
          confirmLabel="Delete"
          onCancel={() => setConfirmDeleteEntry(null)}
          onConfirm={async () => {
            setActionError('');
            try {
              await onDeleteEntry(confirmDeleteEntry.id);
            } catch (e) {
              setActionError(getErrorMessage(e, 'Could not delete entry.'));
            } finally {
              setConfirmDeleteEntry(null);
            }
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

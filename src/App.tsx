import React from 'react';
import { GlassHeader, BottomNav } from './components/nav';
import { displayName } from './lib/identity';
import { isCaptainRole, isReadOnlyForPermission, isStaffRole } from './lib/permissions';
import { useAuth } from './hooks/useAuth';
import { useClubData } from './hooks/useClubData';
import { StudentsView, StudentProfilePage } from './features/students';
import { Dashboard } from './features/dashboard';
import { AttendanceView, ManageSessionsModal } from './features/attendance';
import { TournamentDetailPage, SeriesDetailPage, AchievementsView } from './features/achievements';
import { AnalyticsView } from './features/analytics';
import { computeNotifications, NotificationsView } from './features/notifications';
import { ChangePasswordModal, ProfileView, ParentView, ClubHistoryPage } from './features/profile';
import { AdminPanelView } from './features/adminPanelThemed';
import { SplashScreen, LoginScreen, SignUpScreen, ResetPasswordScreen, NoProfileScreen } from './features/auth';
import { createSupabaseClients, DEFAULT_SUPABASE_URL, DEFAULT_SUPABASE_KEY } from './lib/supabase';

// Create singleton Supabase clients (avoid re-creating on every render)
const supabaseClients = createSupabaseClients(DEFAULT_SUPABASE_URL, DEFAULT_SUPABASE_KEY);

export function AppRoot() {
  return (
    <ErrorBoundary>
      <App supabaseClient={supabaseClients.client} />
    </ErrorBoundary>
  );
}

// Render-time crash guard: the global error banner in index.html catches
// load-time failures; this catches React render errors and offers a reload
// instead of a frozen white screen.
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div
          className="min-h-dvh flex flex-col items-center justify-center gap-4 p-6 text-center"
          style={{ background: 'var(--ack-bg)', color: 'var(--ack-text)', fontFamily: 'Inter, sans-serif' }}
        >
          <p className="font-semibold" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
            Something went wrong while rendering the app.
          </p>
          <p className="text-sm text-[var(--ack-muted)] max-w-sm break-words">{String(this.state.error.message || this.state.error)}</p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => this.setState({ error: null })}
              className="px-4 py-2 rounded-xl text-sm font-semibold border border-[var(--ack-border)]"
              style={{ color: 'var(--ack-heading)' }}
            >
              Try again
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-white"
              style={{ background: 'var(--ack-primary, #245477)' }}
            >
              Reload the app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App({ supabaseClient }) {
  const {
    session,
    profile,
    profileError,
    loading: authLoading,
    signIn,
    signOut,
    signUp,
    signInWithOAuth,
    resetPassword,
    updatePassword,
    refreshProfile,
  } = useAuth(supabaseClient);
  const isLoggedIn = !!session;
  const data = useClubData(supabaseClient, isLoggedIn, session?.user?.id);
  const myPermissions = React.useMemo(() => {
    if (!profile || profile.role !== 'senior_player') return null;
    return data.userPermissions.find((p) => p.user_id === session?.user?.id) ?? null;
  }, [profile, data.userPermissions, session?.user?.id]);

  const isReadOnly = React.useCallback(
    (permission: string): boolean => isReadOnlyForPermission(profile, myPermissions, permission),
    [profile, myPermissions]
  );

  const [tab, setTab] = React.useState('dashboard');
  const [stack, setStack] = React.useState([]);
  const [pendingAction, setPendingAction] = React.useState<Record<string, boolean>>({});
  const [darkMode, setDarkMode] = React.useState(() => localStorage.getItem('akc-dark-mode') === '1');
  const [authView, setAuthView] = React.useState<'login' | 'signup' | 'reset'>(() => {
    // Detect password-reset deep link: Supabase appends ?reset=1 to the redirectTo URL
    // The auth state change listener will fire with event=PASSWORD_RECOVERY to establish session
    const params = new URLSearchParams(window.location.search);
    return params.get('reset') === '1' ? 'reset' : 'login';
  });
  const toggleDarkMode = React.useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('akc-dark-mode', next ? '1' : '0');
      return next;
    });
  }, []);

  const goToTab = React.useCallback((nextTab, action = undefined) => {
    setStack([]);
    setTab(nextTab);
    if (action) setPendingAction(action);
  }, []);
  const consumePendingAction = React.useCallback(() => setPendingAction({}), []);
  const push = React.useCallback((screen) => setStack((prev) => [...prev, screen]), []);
  const goBack = React.useCallback(() => setStack((prev) => prev.slice(0, -1)), []);
  const openStudent = React.useCallback((id) => push(`student:${id}`), [push]);
  const openTournament = React.useCallback((id) => push(`tournament:${id}`), [push]);
  const openSeries = React.useCallback((id) => push(`series:${id}`), [push]);

  // Forced password change: parents created via the coach flow sign in with a
  // random one-time password and a must_change_password flag; block the app
  // until they pick their own password.
  const [forcePwChange, setForcePwChange] = React.useState(false);
  React.useEffect(() => {
    const flagged = !!(isLoggedIn && profile?.role === 'parent' && session?.user?.user_metadata?.must_change_password);
    if (flagged !== forcePwChange) setForcePwChange(flagged);
  }, [isLoggedIn, profile, session, forcePwChange]);

  // Real unread badge: notifications dated after the last visit to the
  // Notifications screen. Staff also receive pending parent info change
  // requests (live-refreshed via realtime subscription).
  const [pendingRequests, setPendingRequests] = React.useState([]);
  const isStaff = isStaffRole(profile?.role);
  const getAllChangeRequests = data.getAllChangeRequests;
  const refreshPendingRequests = React.useCallback(async () => {
    if (!isLoggedIn || !isStaff) {
      setPendingRequests([]);
      return;
    }
    try {
      const rows = await getAllChangeRequests('pending');
      setPendingRequests(rows || []);
    } catch {
      // Silently ignore if RPC is unavailable
    }
  }, [isLoggedIn, isStaff, getAllChangeRequests]);

  React.useEffect(() => {
    refreshPendingRequests();
    if (!isLoggedIn || !isStaff) return;
    const channel = supabaseClient
      .channel('parent-change-requests-bell')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'parent_change_requests' }, () => {
        refreshPendingRequests();
      })
      .subscribe();
    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [isLoggedIn, isStaff, supabaseClient, refreshPendingRequests]);

  const notifications = React.useMemo(
    () => (isLoggedIn ? computeNotifications(data.students, data.attendance, data.achievements, pendingRequests) : []),
    [isLoggedIn, data.students, data.attendance, data.achievements, pendingRequests]
  );
  const unreadCount = React.useMemo(() => {
    const seen = Number(localStorage.getItem('ack-notifications-seen') || 0);
    return notifications.filter((n) => {
      const raw = n?.timestamp || n?.date;
      if (!raw) return false;
      const t = raw.includes('T') ? new Date(raw).getTime() : new Date(raw + 'T00:00:00').getTime();
      return Number.isFinite(t) && t > seen;
    }).length;
  }, [notifications]);

  if (authLoading || (isLoggedIn && data.loading)) return <SplashScreen />;

  // Password reset deep link — user clicked the email link
  if (authView === 'reset') {
    return (
      <ResetPasswordScreen
        onUpdatePassword={updatePassword}
        onDone={() => {
          // Clear the ?reset=1 param and go to login
          window.history.replaceState({}, '', window.location.pathname);
          signOut().then(() => setAuthView('login'));
        }}
      />
    );
  }

  if (!isLoggedIn) {
    if (authView === 'signup') {
      return <SignUpScreen onSignUp={signUp} onSignInWithOAuth={signInWithOAuth} onBackToLogin={() => setAuthView('login')} />;
    }
    return (
      <LoginScreen
        onSignIn={signIn}
        onSignInWithOAuth={signInWithOAuth}
        onShowSignUp={() => setAuthView('signup')}
        onResetPassword={resetPassword}
      />
    );
  }

  if (!profile) {
    return <NoProfileScreen email={session?.user?.email ?? ''} error={profileError} onSignOut={signOut} />;
  }

  if (profile.role === 'parent') {
    return (
      <div className={darkMode ? 'ack-dark' : ''}>
        <ParentView
          profile={profile}
          userEmail={session.user.email}
          parentLinks={data.parentLinks}
          students={data.students}
          attendance={data.attendance}
          achievements={data.achievements}
          tournaments={data.tournaments}
          tournamentSeries={data.tournamentSeries}
          tournamentEvents={data.tournamentEvents}
          eventRegistrations={data.eventRegistrations}
          sessions={data.sessions}
          announcements={data.announcements}
          beltPromotions={data.beltPromotions}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          onUpdateProfile={async (patch) => {
            await data.updateOwnProfile(session.user.id, patch);
            await refreshProfile();
          }}
          supabaseClient={supabaseClient}
          onSignOut={signOut}
          onRedeemLinkingCode={data.redeemLinkingCode}
          onSubmitChildInfoChange={data.submitChildInfoChange}
          onGetMyChangeRequests={data.getMyChangeRequests}
        />
        {forcePwChange && <ChangePasswordModal supabaseClient={supabaseClient} required onClose={() => setForcePwChange(false)} />}
      </div>
    );
  }

  const top = stack[stack.length - 1] || null;
  const staffUser = isStaffRole(profile.role);
  const studentsReadOnly = isReadOnly('can_manage_students');
  const achievementsReadOnly = isReadOnly('can_add_achievements');
  const tournamentsReadOnly = isReadOnly('can_register_tournaments');
  const canPromoteBelts = !isReadOnly('can_promote_belts');
  let content, headerTitle;

  if (top === 'notifications') {
    content = (
      <NotificationsView
        students={data.students}
        attendance={data.attendance}
        achievements={data.achievements}
        changeRequests={pendingRequests}
        onOpenRequests={isCaptainRole(profile.role) ? () => push('admin-panel') : undefined}
      />
    );
    headerTitle = 'Notifications';
  } else if (top === 'admin-panel') {
    content = (
      <AdminPanelView
        onClose={goBack}
        currentUser={session?.user}
        profiles={data.profiles}
        parentLinks={data.parentLinks}
        students={data.students}
        getAllUsers={data.getAllUsers}
        promoteToAdmin={data.promoteToAdmin}
        revokeAdmin={data.revokeAdmin}
        toggleAccountStatus={data.toggleAccountStatus}
        changeUserRole={data.changeUserRole}
        getActivityHistory={data.getActivityHistory}
        revokeLinkingCode={data.revokeLinkingCode}
        manualLinkParentStudent={data.manualLinkParentStudent}
        removeParentStudentLink={data.removeParentStudentLink}
        getActiveLinkingCodes={data.getActiveLinkingCodes}
        getAllChangeRequests={data.getAllChangeRequests}
        approveChangeRequest={data.approveChangeRequest}
        rejectChangeRequest={data.rejectChangeRequest}
        userPermissions={data.userPermissions}
        onCreateStaffAccount={(payload) =>
          data.createStaffAccount({
            email: payload.email,
            name: payload.name,
            role: payload.role,
            permissions: payload.permissions ?? null,
          })
        }
        onResetStaffPassword={(userId) => data.resetParentPassword(userId, undefined)}
        onDeleteStaffUser={data.deleteUser}
        onUpdateUserPermissions={data.updateUserPermissions}
      />
    );
    headerTitle = 'Captain Panel';
  } else if (top === 'history') {
    content = (
      <ClubHistoryPage
        clubHistory={data.clubHistory}
        clubHistoryEntries={data.clubHistoryEntries}
        isStaff={staffUser}
        onAddYear={data.addClubYear}
        onUpdateYear={data.updateClubYear}
        onDeleteYear={data.deleteClubYear}
        onAddEntry={data.addClubHistoryEntry}
        onUpdateEntry={data.updateClubHistoryEntry}
        onDeleteEntry={data.deleteClubHistoryEntry}
      />
    );
    headerTitle = 'Club History';
  } else if (top === 'manageSessions') {
    content = staffUser ? (
      <div className="p-4 sm:p-6 max-w-2xl mx-auto">
        <ManageSessionsModal sessions={data.sessions} onAdd={data.addSession} onDelete={data.deleteSession} onClose={goBack} />
      </div>
    ) : (
      <p className="p-6 text-sm text-[var(--ack-muted)]">Only staff can manage practice sessions.</p>
    );
    headerTitle = 'Practice Sessions';
  } else if (top && top.startsWith('student:')) {
    const student = data.students.find((s) => s.id === top.slice(8));
    content = student ? (
      <StudentProfilePage
        student={student}
        attendance={data.attendance}
        achievements={data.achievements}
        tournaments={data.tournaments}
        tournamentSeries={data.tournamentSeries}
        tournamentEvents={data.tournamentEvents}
        eventRegistrations={data.eventRegistrations}
        profiles={data.profiles}
        parentLinks={data.parentLinks}
        beltPromotions={data.beltPromotions}
        readOnly={studentsReadOnly}
        canPromoteBelts={canPromoteBelts}
        onUpdate={studentsReadOnly ? undefined : data.updateStudent}
        onMarkLeft={studentsReadOnly ? undefined : data.markStudentLeft}
        onReinstate={studentsReadOnly ? undefined : data.reinstateStudent}
        onDelete={studentsReadOnly ? undefined : data.deleteStudent}
        onAddAchievement={achievementsReadOnly ? undefined : data.addAchievement}
        onUpdateAchievement={achievementsReadOnly ? undefined : data.updateAchievement}
        onDeleteAchievement={achievementsReadOnly ? undefined : data.deleteAchievement}
        onAddBeltPromotion={!studentsReadOnly && canPromoteBelts ? data.addBeltPromotion : undefined}
        onDeleteBeltPromotion={!studentsReadOnly && canPromoteBelts ? data.deleteBeltPromotion : undefined}
        onGenerateLinkingCode={staffUser ? data.generateLinkingCode : undefined}
        onManualLinkParentStudent={staffUser ? data.manualLinkParentStudent : undefined}
        onRevokeLinkingCode={staffUser ? data.revokeLinkingCode : undefined}
        onGetActiveLinkingCodes={staffUser ? data.getActiveLinkingCodes : undefined}
        openTournament={openTournament}
      />
    ) : (
      <p className="p-6 text-sm text-gray-400">Student not found.</p>
    );
    headerTitle = student ? displayName(student) : 'Student Profile';
  } else if (top && top.startsWith('tournament:')) {
    const tournament = data.tournaments.find((t) => t.id === top.slice(11));
    content = tournament ? (
      <TournamentDetailPage
        tournament={tournament}
        thisSeries={data.tournamentSeries.find((s) => s.id === tournament.series_id)}
        allSeries={data.tournamentSeries}
        students={data.students}
        events={data.tournamentEvents}
        registrations={data.eventRegistrations}
        achievements={data.achievements}
        readOnly={tournamentsReadOnly}
        achievementsReadOnly={achievementsReadOnly}
        onAddEvent={tournamentsReadOnly ? undefined : data.addEvent}
        onDeleteEvent={tournamentsReadOnly ? undefined : data.deleteEvent}
        onRegister={tournamentsReadOnly ? undefined : data.registerForEvent}
        onUnregister={tournamentsReadOnly ? undefined : data.unregisterFromEvent}
        onSaveResult={achievementsReadOnly ? undefined : (a) => (a.id ? data.updateAchievement(a) : data.addAchievement(a))}
        onDeleteAchievement={achievementsReadOnly ? undefined : data.deleteAchievement}
        onSaveTournament={tournamentsReadOnly ? undefined : data.updateTournament}
        onDeleteTournament={
          tournamentsReadOnly
            ? undefined
            : async (id) => {
                await data.deleteTournament(id);
                goBack();
              }
        }
        onCreateSeries={tournamentsReadOnly ? undefined : data.addSeries}
        openStudent={openStudent}
        openSeries={openSeries}
      />
    ) : (
      <p className="p-6 text-sm text-gray-400">Tournament not found.</p>
    );
    headerTitle = tournament ? tournament.name : 'Tournament';
  } else if (top && top.startsWith('series:')) {
    const series = data.tournamentSeries.find((s) => s.id === top.slice(7));
    content = series ? (
      <SeriesDetailPage
        series={series}
        tournaments={data.tournaments}
        events={data.tournamentEvents}
        registrations={data.eventRegistrations}
        achievements={data.achievements}
        readOnly={tournamentsReadOnly}
        openTournament={openTournament}
        onUpdateTournament={tournamentsReadOnly ? undefined : data.updateTournament}
        onDeleteTournament={tournamentsReadOnly ? undefined : data.deleteTournament}
        onUpdateSeries={tournamentsReadOnly ? undefined : data.updateSeries}
        onDeleteSeries={
          tournamentsReadOnly
            ? undefined
            : async (id) => {
                await data.deleteSeries(id);
                goBack();
              }
        }
      />
    ) : (
      <p className="p-6 text-sm text-gray-400">Series not found.</p>
    );
    headerTitle = series ? series.name : 'Series';
  } else if (tab === 'dashboard') {
    content = (
      <Dashboard
        profile={profile}
        students={data.students}
        attendance={data.attendance}
        achievements={data.achievements}
        sessions={data.sessions}
        announcements={data.announcements}
        onAddAnnouncement={staffUser ? data.addAnnouncement : undefined}
        onUpdateAnnouncement={staffUser ? data.updateAnnouncement : undefined}
        onDeleteAnnouncement={staffUser ? data.deleteAnnouncement : undefined}
        canManageStudents={!studentsReadOnly}
        canRegisterTournaments={!tournamentsReadOnly}
        canManageSessions={staffUser}
        goToTab={goToTab}
        push={push}
      />
    );
    headerTitle = 'Ananda College Karate';
  } else if (tab === 'students') {
    content = (
      <StudentsView
        students={data.students}
        attendance={data.attendance}
        onAddStudent={studentsReadOnly ? undefined : data.addStudent}
        openStudent={openStudent}
        autoOpenAdd={!studentsReadOnly && !!pendingAction.addStudent}
        onConsumeAutoOpen={consumePendingAction}
        onImportStudents={studentsReadOnly ? undefined : data.addStudentsBatch}
        readOnly={studentsReadOnly}
      />
    );
    headerTitle = 'Students';
  } else if (tab === 'attendance') {
    content = (
      <AttendanceView
        students={data.students}
        attendance={data.attendance}
        sessions={data.sessions}
        onMark={data.markAttendance}
        onRemoveMark={data.deleteAttendance}
        onMarkAllAbsent={data.markAllAbsent}
        currentUser={{ ...session.user, name: profile.name }}
        readOnly={isReadOnly('can_mark_attendance')}
      />
    );
    headerTitle = 'Attendance';
  } else if (tab === 'achievements') {
    content = (
      <AchievementsView
        students={data.students}
        tournaments={data.tournaments}
        tournamentSeries={data.tournamentSeries}
        events={data.tournamentEvents}
        registrations={data.eventRegistrations}
        achievements={data.achievements}
        readOnly={tournamentsReadOnly}
        achievementsReadOnly={achievementsReadOnly}
        onAddTournament={tournamentsReadOnly ? undefined : data.addTournament}
        onUpdateTournament={tournamentsReadOnly ? undefined : data.updateTournament}
        onDeleteTournament={tournamentsReadOnly ? undefined : data.deleteTournament}
        onCreateSeries={tournamentsReadOnly ? undefined : data.addSeries}
        onUpdateSeries={tournamentsReadOnly ? undefined : data.updateSeries}
        onDeleteSeries={tournamentsReadOnly ? undefined : data.deleteSeries}
        onAddAchievement={achievementsReadOnly ? undefined : data.addAchievement}
        onUpdateAchievement={achievementsReadOnly ? undefined : data.updateAchievement}
        onDeleteAchievement={achievementsReadOnly ? undefined : data.deleteAchievement}
        autoOpenAdd={!tournamentsReadOnly && !!pendingAction.newTournament}
        onConsumeAutoOpen={consumePendingAction}
        openTournament={openTournament}
        openSeries={openSeries}
        openStudent={openStudent}
      />
    );
    headerTitle = 'Achievements & Tournaments';
  } else if (tab === 'analytics') {
    content = (
      <AnalyticsView
        students={data.students}
        attendance={data.attendance}
        sessions={data.sessions}
        achievements={data.achievements}
        eventRegistrations={data.eventRegistrations}
        openStudent={openStudent}
      />
    );
    headerTitle = 'Analytics';
  } else if (tab === 'profile') {
    content = (
      <ProfileView
        profile={profile}
        user={session.user}
        profiles={data.profiles}
        userPermissions={data.userPermissions}
        supabaseClient={supabaseClient}
        onSignOut={signOut}
        onUpdateProfile={async (patch) => {
          await data.updateOwnProfile(session.user.id, patch);
          await refreshProfile();
        }}
        onCreateStaffAccount={data.createStaffAccount}
        onUpdateUserPermissions={data.updateUserPermissions}
        onDeleteUser={data.deleteUser}
        onResetParentPassword={data.resetParentPassword}
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
        push={push}
        onOpenHistory={() => push('history')}
        onExportBackup={() => {
          const payload = {
            exported_at: new Date().toISOString(),
            app: 'Ananda College Karate Management System',
            students: data.students,
            attendance: data.attendance,
            sessions: data.sessions,
            achievements: data.achievements,
            tournaments: data.tournaments,
            tournament_series: data.tournamentSeries,
            tournament_events: data.tournamentEvents,
            event_registrations: data.eventRegistrations,
            club_history: data.clubHistory,
            club_history_entries: data.clubHistoryEntries,
            announcements: data.announcements,
            belt_promotions: data.beltPromotions,
          };
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `ack-backup-${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }}
      />
    );
    headerTitle = 'My Profile';
  }

  const screenKey = top || tab;

  return (
    <div className={`min-h-dvh bg-[var(--ack-bg)] sm:flex ${darkMode ? 'ack-dark' : ''}`}>
      <BottomNav tab={tab} setTab={goToTab} />
      <div className="flex-1 min-w-0">
        <GlassHeader
          title={headerTitle}
          avatarName={profile.name || session.user.email}
          avatarPhoto={profile.avatar_url}
          onBack={stack.length > 0 ? goBack : undefined}
          onAvatarClick={stack.length === 0 ? () => goToTab('profile') : undefined}
          onBellClick={stack.length === 0 ? () => push('notifications') : undefined}
          unread={unreadCount}
        />
        <div key={screenKey} className="ios-screen-in">
          {content}
        </div>
      </div>
    </div>
  );
}

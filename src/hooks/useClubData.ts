import React from 'react';

export function useClubData(supabaseClient, supabaseSecondaryClient, enabled, userId) {
  const [students, setStudents] = React.useState([]);
  const [attendance, setAttendance] = React.useState([]);
  const [achievements, setAchievements] = React.useState([]);
  const [tournaments, setTournaments] = React.useState([]);
  const [tournamentSeries, setTournamentSeries] = React.useState([]);
  const [tournamentEvents, setTournamentEvents] = React.useState([]);
  const [eventRegistrations, setEventRegistrations] = React.useState([]);
  const [sessions, setSessions] = React.useState([]);
  const [settings, setSettings] = React.useState({ id: 1, weight_attendance: 0.6 });
  const [profiles, setProfiles] = React.useState([]);
  const [parentLinks, setParentLinks] = React.useState([]);
  const [userPermissions, setUserPermissions] = React.useState([]);
  const [clubHistory, setClubHistory] = React.useState([]);
  const [clubHistoryEntries, setClubHistoryEntries] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  const refetch = React.useCallback(
    async (table) => {
      const setters = {
        students: setStudents,
        attendance: setAttendance,
        achievements: setAchievements,
        tournaments: setTournaments,
        tournament_series: setTournamentSeries,
        tournament_events: setTournamentEvents,
        event_registrations: setEventRegistrations,
        sessions: setSessions,
        profiles: setProfiles,
        parent_students: setParentLinks,
        user_permissions: setUserPermissions,
        club_history: setClubHistory,
        club_history_entries: setClubHistoryEntries,
      };
      if (table === 'club_settings') {
        const { data } = await supabaseClient.from('club_settings').select('*').eq('id', 1).single();
        if (data) setSettings(data);
        return;
      }
      // Former members (left_at set) are filtered at the UI layer — the
      // database no longer uses a deleted_at column.
      const query = supabaseClient.from(table).select('*');
      const { data, error } = await query;
      if (error) {
        console.error(`Failed to load ${table}:`, error);
        return;
      }
      setters[table]?.(data || []);
    },
    [supabaseClient]
  );

  const refetchAll = React.useCallback(async () => {
    await Promise.all([
      refetch('students'),
      refetch('attendance'),
      refetch('achievements'),
      refetch('tournaments'),
      refetch('tournament_series'),
      refetch('tournament_events'),
      refetch('event_registrations'),
      refetch('sessions'),
      refetch('club_settings'),
      refetch('profiles'),
      refetch('parent_students'),
      refetch('user_permissions'),
      refetch('club_history'),
      refetch('club_history_entries'),
    ]);
  }, [refetch]);

  // Apply a realtime change to local state directly instead of re-downloading
  // the whole table. This keeps cross-device sync instant and cheap; full
  // refetches only happen after our own mutations or an explicit refresh.
  const applyChange = React.useCallback(
    (table, payload) => {
      const setters = {
        students: setStudents,
        attendance: setAttendance,
        achievements: setAchievements,
        tournaments: setTournaments,
        tournament_series: setTournamentSeries,
        tournament_events: setTournamentEvents,
        event_registrations: setEventRegistrations,
        sessions: setSessions,
        profiles: setProfiles,
        parent_students: setParentLinks,
        user_permissions: setUserPermissions,
        club_history: setClubHistory,
        club_history_entries: setClubHistoryEntries,
      };
      const { eventType, new: row, old: oldRow } = payload;
      if (table === 'club_settings' && row && eventType === 'UPDATE') {
        setSettings(row);
        return;
      }
      // Parent links are personal: a parent must never receive another parent's
      // link rows through realtime, even though RLS already trims their queries.
      if (table === 'parent_students') {
        const ownerId = eventType === 'DELETE' ? oldRow?.parent_id : row?.parent_id;
        if (!ownerId || ownerId !== userId) return;
      }
      const setter = setters[table];
      if (!setter || !row) return;
      setter((prev) => {
        switch (eventType) {
          case 'INSERT':
            return prev.some((r) => r.id === row.id) ? prev : [row, ...prev];
          case 'UPDATE':
            return prev.map((r) => (r.id === row.id ? row : r));
          case 'DELETE':
            return prev.filter((r) => r.id !== (oldRow && oldRow.id));
          default:
            return prev;
        }
      });
    },
    [userId]
  );

  React.useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      await refetchAll();
      if (!cancelled) setLoading(false);
    })();
    const channel = supabaseClient
      .channel('club-data-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'students' }, (p) => applyChange('students', p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, (p) => applyChange('attendance', p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'achievements' }, (p) => applyChange('achievements', p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions' }, (p) => applyChange('sessions', p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tournament_events' }, (p) => applyChange('tournament_events', p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_registrations' }, (p) => applyChange('event_registrations', p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'parent_students' }, (p) => applyChange('parent_students', p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'club_history' }, (p) => applyChange('club_history', p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'club_history_entries' }, (p) => applyChange('club_history_entries', p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tournaments' }, (p) => applyChange('tournaments', p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tournament_series' }, (p) => applyChange('tournament_series', p))
      .subscribe();
    return () => {
      cancelled = true;
      supabaseClient.removeChannel(channel);
    };
  }, [enabled, refetchAll, applyChange, supabaseClient]);

  // No admission_id from the client — the DB trigger assigns it (see
  // database-schema.sql: assign_admission_id). We select() the inserted row
  // so the roster gets the server-assigned ID immediately.
  const addStudent = React.useCallback(
    async (student) => {
      const { admission_id, ...rest } = student;
      const { data, error } = await supabaseClient.from('students').insert(rest).select().single();
      if (error) throw error;
      if (data) setStudents((prev) => (prev.some((r) => r.id === data.id) ? prev : [data, ...prev]));
    },
    [supabaseClient]
  );
  // CSV import: one batched INSERT, select() returns every row with its
  // server-assigned admission_id so the roster updates immediately.
  const addStudentsBatch = React.useCallback(
    async (students) => {
      if (!students.length) return;
      const { data, error } = await supabaseClient.from('students').insert(students).select();
      if (error) throw error;
      if (data && data.length)
        setStudents((prev) => {
          const ids = new Set(prev.map((r) => r.id));
          return [...data.filter((r) => !ids.has(r.id)), ...prev];
        });
    },
    [supabaseClient]
  );
  const updateStudent = React.useCallback(
    async (student) => {
      const { id, ...rest } = student;
      const { error } = await supabaseClient.from('students').update(rest).eq('id', id);
      if (error) throw error;
      await refetch('students');
    },
    [refetch, supabaseClient]
  );
  // Mark a student as a former member: attendance marking stops (the UI hides
  // them from active roster) but their attendance/achievement history stays
  // intact and parents can still view their records.
  const markStudentLeft = React.useCallback(
    async (id) => {
      // Keep parent links intact so parents can still view historical records
      const { error } = await supabaseClient.from('students').update({ left_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
      await refetch('students');
    },
    [refetch, supabaseClient]
  );

  // Bring a former member back into the active roster.
  const reinstateStudent = React.useCallback(
    async (id) => {
      const { error } = await supabaseClient.from('students').update({ left_at: null }).eq('id', id);
      if (error) throw error;
      await refetch('students');
    },
    [refetch, supabaseClient]
  );

  // Permanent erase of a former member: the student and all of their
  // attendance, achievements and registrations are gone for good.
  const deleteStudent = React.useCallback(
    async (id) => {
      await supabaseClient.from('parent_students').delete().eq('student_id', id);
      await supabaseClient.from('attendance').delete().eq('student_id', id);
      await supabaseClient.from('achievements').delete().eq('student_id', id);
      await supabaseClient.from('event_registrations').delete().eq('student_id', id);
      const { error } = await supabaseClient.from('students').delete().eq('id', id);
      if (error) throw error;
      setStudents((prev) => prev.filter((s) => s.id !== id));
      await Promise.all([refetch('profiles'), refetch('parent_students')]);
    },
    [refetch, supabaseClient]
  );

  // Race-safe: try INSERT first. If another coach (or another device) already
  // marked this student a moment ago, the unique constraint fires 23505 and
  // we switch to an UPDATE instead of erroring out.
  const markAttendance = React.useCallback(
    async (rec) => {
      const { error: insErr } = await supabaseClient.from('attendance').insert(rec);
      if (!insErr) {
        await refetch('attendance');
        return;
      }
      if (insErr.code === '23505') {
        let query = supabaseClient.from('attendance').update(rec).eq('student_id', rec.student_id).eq('date', rec.date);
        query = rec.session_id ? query.eq('session_id', rec.session_id) : query.is('session_id', null);
        const { error } = await query;
        if (error) throw error;
        await refetch('attendance');
        return;
      }
      throw insErr;
    },
    [refetch, supabaseClient]
  );

  const deleteAttendance = React.useCallback(
    async (id) => {
      const { error } = await supabaseClient.from('attendance').delete().eq('id', id);
      if (error) throw error;
      await refetch('attendance');
    },
    [refetch, supabaseClient]
  );

  const markAllAbsent = React.useCallback(
    async ({ date, session_id, studentIds, marked_by }) => {
      if (!studentIds || studentIds.length === 0) return;
      const rows = studentIds.map((student_id) => ({
        student_id,
        date,
        session_id: session_id || null,
        status: 'absent',
        marked_by,
        notes: null,
      }));
      
      // Use PostgreSQL RPC for bulk upsert (single query, handles conflicts automatically)
      const { error } = await supabaseClient.rpc('bulk_mark_attendance', {
        attendance_records: rows
      });
      
      if (error) throw error;
      await refetch('attendance');
    },
    [refetch, supabaseClient]
  );

  const addAchievement = React.useCallback(
    async (a) => {
      const { error } = await supabaseClient.from('achievements').insert(a);
      if (error) throw error;
      await refetch('achievements');
    },
    [refetch, supabaseClient]
  );
  const updateAchievement = React.useCallback(
    async (a) => {
      const { id, ...rest } = a;
      const { error } = await supabaseClient.from('achievements').update(rest).eq('id', id);
      if (error) throw error;
      await refetch('achievements');
    },
    [refetch, supabaseClient]
  );
  const deleteAchievement = React.useCallback(
    async (id) => {
      const { error } = await supabaseClient.from('achievements').delete().eq('id', id);
      if (error) throw error;
      await refetch('achievements');
    },
    [refetch, supabaseClient]
  );

  const addTournament = React.useCallback(
    async (t) => {
      const { data, error } = await supabaseClient.from('tournaments').insert(t).select().single();
      if (error) throw error;
      await refetch('tournaments');
      return data;
    },
    [refetch, supabaseClient]
  );
  const updateTournament = React.useCallback(
    async (t) => {
      const { id, ...rest } = t;
      const { error } = await supabaseClient.from('tournaments').update(rest).eq('id', id);
      if (error) throw error;
      await refetch('tournaments');
    },
    [refetch, supabaseClient]
  );
  const deleteTournament = React.useCallback(
    async (id) => {
      const { error } = await supabaseClient.from('tournaments').delete().eq('id', id);
      if (error) throw error;
      await Promise.all([refetch('tournaments'), refetch('tournament_events'), refetch('event_registrations'), refetch('achievements')]);
    },
    [refetch, supabaseClient]
  );

  const addSeries = React.useCallback(
    async (s) => {
      const { data, error } = await supabaseClient.from('tournament_series').insert(s).select().single();
      if (error) throw error;
      await refetch('tournament_series');
      return data;
    },
    [refetch, supabaseClient]
  );

  const addEvent = React.useCallback(
    async (e) => {
      const { data, error } = await supabaseClient.from('tournament_events').insert(e).select().single();
      if (error) throw error;
      await refetch('tournament_events');
      return data;
    },
    [refetch, supabaseClient]
  );
  const deleteEvent = React.useCallback(
    async (id) => {
      const { error } = await supabaseClient.from('tournament_events').delete().eq('id', id);
      if (error) throw error;
      await Promise.all([refetch('tournament_events'), refetch('event_registrations'), refetch('achievements')]);
    },
    [refetch, supabaseClient]
  );

  const registerForEvent = React.useCallback(
    async (reg) => {
      const { error } = await supabaseClient.from('event_registrations').insert(reg);
      if (error && error.code !== '23505') throw error; // ignore duplicate-registration conflicts
      await refetch('event_registrations');
    },
    [refetch, supabaseClient]
  );
  const unregisterFromEvent = React.useCallback(
    async (id) => {
      const { error } = await supabaseClient.from('event_registrations').delete().eq('id', id);
      if (error) throw error;
      await refetch('event_registrations');
    },
    [refetch, supabaseClient]
  );

  const addSession = React.useCallback(
    async (s) => {
      const { error } = await supabaseClient.from('sessions').insert(s);
      if (error) throw error;
      await refetch('sessions');
    },
    [refetch, supabaseClient]
  );
  const deleteSession = React.useCallback(
    async (id) => {
      const { error } = await supabaseClient.from('sessions').delete().eq('id', id);
      if (error) throw error;
      await refetch('sessions');
    },
    [refetch, supabaseClient]
  );
  const updateSettings = React.useCallback(
    async (patch) => {
      const { error } = await supabaseClient.from('club_settings').update(patch).eq('id', 1);
      if (error) throw error;
      await refetch('club_settings');
    },
    [refetch, supabaseClient]
  );
  const updateOwnProfile = React.useCallback(
    async (userId, patch) => {
      const { error } = await supabaseClient.from('profiles').update(patch).eq('id', userId);
      if (error) throw error;
      await refetch('profiles');
    },
    [refetch, supabaseClient]
  );

  const createParentAccount = React.useCallback(
    async ({ email, password, studentIds, name }) => {
      const { data, error } = await supabaseSecondaryClient.auth.signUp({ email, password, options: { data: { role: 'parent', name } } });
      if (error) {
        console.error('Parent signup error:', error);
        throw error;
      }
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        await supabaseSecondaryClient.auth.signOut();
        throw new Error('That email is already registered to an account. Use a different email for this parent.');
      }
      const newUserId = data.user?.id;
      if (newUserId) {
        await new Promise((r) => setTimeout(r, 500));
        const profileUpdate = await supabaseClient.from('profiles').update({ role: 'parent', name }).eq('id', newUserId);
        if (profileUpdate.error) {
          console.error('Profile update error:', profileUpdate.error);
          throw profileUpdate.error;
        }
        if (studentIds && studentIds.length > 0) {
          const linkResult = await supabaseClient.from('parent_students').insert(studentIds.map((student_id) => ({ parent_id: newUserId, student_id })));
          if (linkResult.error) {
            console.error('Student linking error:', linkResult.error);
            throw linkResult.error;
          }
        }
      }
      await supabaseSecondaryClient.auth.signOut();
      await Promise.all([refetch('profiles'), refetch('parent_students')]);
    },
    [refetch, supabaseClient, supabaseSecondaryClient]
  );

  const resetParentPassword = React.useCallback(
    async (userId, newPassword) => {
      // Check if user is staff or parent
      const profile = profiles.find(p => p.id === userId);
      if (!profile) throw new Error('User not found');
      
      if (['coach', 'captain', 'senior_player'].includes(profile.role)) {
        // Staff users: use admin_reset_staff_password (always returns "000000")
        const { data, error } = await supabaseClient.rpc('admin_reset_staff_password', {
          target_user_id: userId,
        });
        if (error) throw error;
        return data; // Returns "000000"
      } else {
        // Parent users: use the old function with random password
        const { data, error } = await supabaseClient.rpc('admin_reset_parent_password', {
          target_user_id: userId,
          new_password: newPassword || null,
        });
        if (error) throw error;
        return data;
      }
    },
    [supabaseClient, profiles]
  );

  const createParentAccountByPhone = React.useCallback(
    async ({ phone, studentIds, name, password }) => {
      const cleanPhone = phone.replace(/\D/g, '');
      
      // First try to create the account
      const { data, error } = await supabaseClient.rpc('admin_create_parent_login', {
        student_ids: studentIds,
        login_phone: phone,
        parent_name: name,
        new_password: password || null,
      });
      
      if (error) {
        // If account already exists, use the purpose-built RPC to link students
        // to the correct parent (matched by synthetic email from phone number).
        if (error.message && error.message.includes('already exists')) {
          for (const sid of studentIds) {
            await supabaseClient.rpc('link_student_to_phone_parent', {
              login_phone: phone,
              p_student_id: sid,
            });
          }
          await Promise.all([refetch('profiles'), refetch('parent_students')]);
          return 'LINKED_TO_EXISTING';
        }
        throw error;
      }
      
      await Promise.all([refetch('profiles'), refetch('parent_students')]);
      return data; // the generated password
    },
    [refetch, supabaseClient]
  );

  // Link/unlink additional students on an EXISTING parent account (staff RLS
  // policy "Staff can manage parent links" allows direct inserts/deletes).
  const linkParentToStudent = React.useCallback(
    async (parentId, studentId) => {
      const { error } = await supabaseClient.from('parent_students').insert({ parent_id: parentId, student_id: studentId });
      if (error) {
        console.error('Link parent to student error:', error);
        throw new Error(error.message || 'Could not link student to parent');
      }
      await refetch('parent_students');
    },
    [refetch, supabaseClient]
  );

  const unlinkParentFromStudent = React.useCallback(
    async (parentId, studentId) => {
      const { error } = await supabaseClient.from('parent_students').delete().eq('parent_id', parentId).eq('student_id', studentId);
      if (error) throw error;
      await refetch('parent_students');
    },
    [refetch, supabaseClient]
  );

  // === LINKING CODE FUNCTIONS ===
  
  const generateLinkingCode = React.useCallback(
    async (studentId: string): Promise<string> => {
      const { data, error } = await supabaseClient.rpc('generate_linking_code', {
        p_student_id: studentId,
      });
      if (error) throw new Error(error.message || 'Could not generate linking code');
      return data; // Returns the plain code (shown only once)
    },
    [supabaseClient]
  );

  const redeemLinkingCode = React.useCallback(
    async (code: string, parentId: string) => {
      const { data, error } = await supabaseClient.rpc('redeem_linking_code', {
        p_code: code,
        p_parent_id: parentId,
      });
      if (error) throw new Error(error.message || 'Invalid or expired linking code');
      await Promise.all([refetch('parent_students'), refetch('profiles')]);
      return data; // Returns { success, student_id, link_created, was_already_linked }
    },
    [refetch, supabaseClient]
  );

  const revokeLinkingCode = React.useCallback(
    async (codeId: string): Promise<boolean> => {
      const { data, error } = await supabaseClient.rpc('revoke_linking_code', {
        p_code_id: codeId,
      });
      if (error) throw new Error(error.message || 'Could not revoke linking code');
      return data;
    },
    [supabaseClient]
  );

  const manualLinkParentStudent = React.useCallback(
    async (parentId: string, studentId: string): Promise<boolean> => {
      const { data, error } = await supabaseClient.rpc('manual_link_parent_student', {
        p_parent_id: parentId,
        p_student_id: studentId,
      });
      if (error) throw new Error(error.message || 'Could not link parent to student');
      await refetch('parent_students');
      return data;
    },
    [refetch, supabaseClient]
  );

  const removeParentStudentLink = React.useCallback(
    async (parentId: string, studentId: string): Promise<boolean> => {
      const { data, error } = await supabaseClient.rpc('remove_parent_student_link', {
        p_parent_id: parentId,
        p_student_id: studentId,
      });
      if (error) throw new Error(error.message || 'Could not remove link');
      await refetch('parent_students');
      return data;
    },
    [refetch, supabaseClient]
  );

  const getActiveLinkingCodes = React.useCallback(
    async (studentId: string) => {
      const { data, error } = await supabaseClient.rpc('get_active_linking_codes', {
        p_student_id: studentId,
      });
      if (error) throw new Error(error.message || 'Could not fetch linking codes');
      return data || [];
    },
    [supabaseClient]
  );

  // === USER MANAGEMENT FUNCTIONS ===
  
  const createStaffAccount = React.useCallback(
    async ({ email, password, name, role, permissions }) => {
      const { data, error } = await supabaseSecondaryClient.auth.signUp({
        email: email.trim(),
        password: '000000',
        options: { data: { role, name, must_change_password: true } },
      });

      if (error) throw new Error(error.message || 'Could not create staff account');

      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        await supabaseSecondaryClient.auth.signOut();
        throw new Error('That email is already registered. Use a different email.');
      }

      const newUserId = data.user?.id;
      if (newUserId) {
        // Give the auth trigger ~800 ms to create the profiles row before updating role.
        await new Promise((r) => setTimeout(r, 800));
        const { error: updateError } = await supabaseClient
          .from('profiles')
          .update({ role, name })
          .eq('id', newUserId);
        if (updateError) console.error('Profile update error:', updateError);

        if (role === 'senior_player') {
          const permsToInsert = permissions || {
            can_mark_attendance: false,
            can_manage_students: false,
            can_add_achievements: false,
            can_register_tournaments: false,
            can_promote_belts: false,
          };
          const { error: permError } = await supabaseClient
            .from('user_permissions')
            .insert({ user_id: newUserId, ...permsToInsert });
          if (permError) console.error('Permissions insert error:', permError);
        }
      }

      await supabaseSecondaryClient.auth.signOut();
      await Promise.all([refetch('profiles'), refetch('user_permissions')]);
    },
    [refetch, supabaseClient, supabaseSecondaryClient]
  );

  const updateUserPermissions = React.useCallback(
    async (userId, permissions) => {
      const { error } = await supabaseClient
        .from('user_permissions')
        .upsert({ user_id: userId, ...permissions, updated_at: new Date().toISOString() });
      
      if (error) {
        console.error('Update permissions error:', error);
        throw error;
      }
      await refetch('user_permissions');
    },
    [refetch, supabaseClient]
  );

  const deleteUser = React.useCallback(
    async (userId) => {
      
      // Use database function to delete user completely (auth + profile + permissions)
      const { data, error } = await supabaseClient.rpc('admin_delete_user', {
        target_user_id: userId
      });
      
      
      if (error) {
        console.error('Delete user error:', error);
        throw new Error(error.message || 'Could not delete user');
      }
      
      // Force refetch to update UI
      await Promise.all([refetch('profiles'), refetch('user_permissions')]);
    },
    [refetch, supabaseClient]
  );

  // â”€â”€ Club History â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const addClubYear = React.useCallback(
    async (record) => {
      const { data, error } = await supabaseClient.from('club_history').insert(record).select().single();
      if (error) throw error;
      await refetch('club_history');
      return data;
    },
    [refetch, supabaseClient]
  );

  const updateClubYear = React.useCallback(
    async (record) => {
      const { id, ...rest } = record;
      const { error } = await supabaseClient
        .from('club_history')
        .update({ ...rest, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
      await refetch('club_history');
    },
    [refetch, supabaseClient]
  );

  const deleteClubYear = React.useCallback(
    async (id) => {
      const { error } = await supabaseClient.from('club_history').delete().eq('id', id);
      if (error) throw error;
      await Promise.all([refetch('club_history'), refetch('club_history_entries')]);
    },
    [refetch, supabaseClient]
  );

  const addClubHistoryEntry = React.useCallback(
    async (entry) => {
      const { data, error } = await supabaseClient.from('club_history_entries').insert(entry).select().single();
      if (error) throw error;
      await refetch('club_history_entries');
      return data;
    },
    [refetch, supabaseClient]
  );

  const updateClubHistoryEntry = React.useCallback(
    async (entry) => {
      const { id, ...rest } = entry;
      const { error } = await supabaseClient.from('club_history_entries').update(rest).eq('id', id);
      if (error) throw error;
      await refetch('club_history_entries');
    },
    [refetch, supabaseClient]
  );

  const deleteClubHistoryEntry = React.useCallback(
    async (id) => {
      const { error } = await supabaseClient.from('club_history_entries').delete().eq('id', id);
      if (error) throw error;
      await refetch('club_history_entries');
    },
    [refetch, supabaseClient]
  );

  // === ADMIN PANEL FUNCTIONS ===

  const getAllUsers = React.useCallback(
    async (filters: { role?: string; disabled?: boolean; search?: string; limit?: number; offset?: number } = {}) => {
      const { role, disabled, search, limit = 50, offset = 0 } = filters;
      const { data, error } = await supabaseClient.rpc('get_all_users', {
        p_role_filter: role || null,
        p_disabled_filter: disabled !== undefined ? disabled : null,
        p_search: search || null,
        p_limit: limit,
        p_offset: offset,
      });
      if (error) throw new Error(error.message || 'Could not fetch users');
      return data || [];
    },
    [supabaseClient]
  );

  const promoteToAdmin = React.useCallback(
    async (userId: string, role: 'admin' | 'super_admin' = 'admin') => {
      const { data, error } = await supabaseClient.rpc('promote_to_admin', {
        p_user_id: userId,
        p_role: role,
      });
      if (error) throw new Error(error.message || 'Could not promote user');
      await refetch('profiles');
      return data;
    },
    [refetch, supabaseClient]
  );

  const revokeAdmin = React.useCallback(
    async (userId: string, newRole: string = 'parent') => {
      const { data, error } = await supabaseClient.rpc('revoke_admin', {
        p_user_id: userId,
        p_new_role: newRole,
      });
      if (error) throw new Error(error.message || 'Could not revoke admin privileges');
      await refetch('profiles');
      return data;
    },
    [refetch, supabaseClient]
  );

  const toggleAccountStatus = React.useCallback(
    async (userId: string, disable: boolean) => {
      const { data, error } = await supabaseClient.rpc('toggle_account_status', {
        p_user_id: userId,
        p_disable: disable,
      });
      if (error) throw new Error(error.message || 'Could not toggle account status');
      await refetch('profiles');
      return data;
    },
    [refetch, supabaseClient]
  );

  const changeUserRole = React.useCallback(
    async (userId: string, newRole: string) => {
      const { data, error } = await supabaseClient.rpc('change_user_role', {
        p_user_id: userId,
        p_new_role: newRole,
      });
      if (error) throw new Error(error.message || 'Could not change user role');
      await refetch('profiles');
      return data;
    },
    [refetch, supabaseClient]
  );

  const getActivityHistory = React.useCallback(
    async (filters: { action?: string; userId?: string; limit?: number; offset?: number } = {}) => {
      const { action, userId, limit = 50, offset = 0 } = filters;
      const { data, error } = await supabaseClient.rpc('get_activity_history', {
        p_action_filter: action || null,
        p_user_filter: userId || null,
        p_limit: limit,
        p_offset: offset,
      });
      if (error) throw new Error(error.message || 'Could not fetch activity history');
      return data || [];
    },
    [supabaseClient]
  );

  return {
    students,
    attendance,
    achievements,
    tournaments,
    tournamentSeries,
    tournamentEvents,
    eventRegistrations,
    sessions,
    settings,
    profiles,
    parentLinks,
    userPermissions,
    loading,
    addStudent,
    addStudentsBatch,
    updateStudent,
    markStudentLeft,
    reinstateStudent,
    deleteStudent,
    markAttendance,
    deleteAttendance,
    markAllAbsent,
    addAchievement,
    updateAchievement,
    deleteAchievement,
    addTournament,
    updateTournament,
    deleteTournament,
    addSeries,
    addEvent,
    deleteEvent,
    registerForEvent,
    unregisterFromEvent,
    addSession,
    deleteSession,
    updateSettings,
    updateOwnProfile,
    createParentAccount,
    createParentAccountByPhone,
    resetParentPassword,
    linkParentToStudent,
    unlinkParentFromStudent,
    generateLinkingCode,
    redeemLinkingCode,
    revokeLinkingCode,
    manualLinkParentStudent,
    removeParentStudentLink,
    getActiveLinkingCodes,
    refetchAll,
    createStaffAccount,
    updateUserPermissions,
    deleteUser,
    clubHistory,
    clubHistoryEntries,
    addClubYear,
    updateClubYear,
    deleteClubYear,
    addClubHistoryEntry,
    updateClubHistoryEntry,
    deleteClubHistoryEntry,
    // Admin panel functions
    getAllUsers,
    promoteToAdmin,
    revokeAdmin,
    toggleAccountStatus,
    changeUserRole,
    getActivityHistory,
  };
}



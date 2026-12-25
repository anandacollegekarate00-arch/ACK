import React from 'react';

export function useClubData(supabaseClient, enabled, userId) {
  const [students, setStudents] = React.useState([]);
  const [attendance, setAttendance] = React.useState([]);
  const [achievements, setAchievements] = React.useState([]);
  const [tournaments, setTournaments] = React.useState([]);
  const [tournamentSeries, setTournamentSeries] = React.useState([]);
  const [tournamentEvents, setTournamentEvents] = React.useState([]);
  const [eventRegistrations, setEventRegistrations] = React.useState([]);
  const [sessions, setSessions] = React.useState([]);
  const [settings, setSettings] = React.useState({ id: 1 });
  const [profiles, setProfiles] = React.useState([]);
  const [parentLinks, setParentLinks] = React.useState([]);
  const [userPermissions, setUserPermissions] = React.useState([]);
  const [clubHistory, setClubHistory] = React.useState([]);
  const [clubHistoryEntries, setClubHistoryEntries] = React.useState([]);
  const [announcements, setAnnouncements] = React.useState([]);
  const [beltPromotions, setBeltPromotions] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const mountedRef = React.useRef(true);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refetch = React.useCallback(
    async (table: string, signal?: AbortSignal) => {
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
        announcements: setAnnouncements,
        belt_promotions: setBeltPromotions,
      };
      if (table === 'club_settings') {
        const req = supabaseClient.from('club_settings').select('*').eq('id', 1);
        const { data } = await (signal && req.abortSignal ? req.abortSignal(signal).single() : req.single());
        if (!mountedRef.current || signal?.aborted) return;
        if (data) setSettings(data);
        return;
      }
      // Former members (left_at set) are filtered at the UI layer — the
      // database no longer uses a deleted_at column.
      const base = supabaseClient.from(table).select('*');
      const { data, error } = await (signal && base.abortSignal ? base.abortSignal(signal) : base);
      if (!mountedRef.current || signal?.aborted) return;
      if (error) {
        // Optional migration tables fail gracefully before 0027 is applied.
        if (error.code === '42P01' && (table === 'announcements' || table === 'belt_promotions')) {
          return;
        }
        console.error(`Failed to load ${table}:`, error);
        return;
      }
      setters[table]?.(data || []);
    },
    [supabaseClient]
  );

  const refetchAll = React.useCallback(
    async (signal?: AbortSignal) => {
      await Promise.all([
        refetch('students', signal),
        refetch('attendance', signal),
        refetch('achievements', signal),
        refetch('tournaments', signal),
        refetch('tournament_series', signal),
        refetch('tournament_events', signal),
        refetch('event_registrations', signal),
        refetch('sessions', signal),
        refetch('club_settings', signal),
        refetch('profiles', signal),
        refetch('parent_students', signal),
        refetch('user_permissions', signal),
        refetch('club_history', signal),
        refetch('club_history_entries', signal),
        refetch('announcements', signal),
        refetch('belt_promotions', signal),
      ]);
    },
    [refetch]
  );

  // Apply a realtime change to local state directly instead of re-downloading
  // the whole table. This keeps cross-device sync instant and cheap; full
  // refetches only happen after our own mutations or an explicit refresh.
  const applyChange = React.useCallback(
    (table, payload) => {
      if (!mountedRef.current) return;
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
        announcements: setAnnouncements,
        belt_promotions: setBeltPromotions,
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
      if (!setter) return;
      if (eventType !== 'DELETE' && !row) return;
      setter((prev) => {
        switch (eventType) {
          case 'INSERT':
            return prev.some((r) => r.id === row.id) ? prev : [row, ...prev];
          case 'UPDATE':
            return prev.map((r) => (r.id === row.id ? row : r));
          case 'DELETE':
            return oldRow?.id ? prev.filter((r) => r.id !== oldRow.id) : prev;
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
    const controller = new AbortController();
    (async () => {
      await refetchAll(controller.signal);
      if (!cancelled && mountedRef.current) setLoading(false);
    })();
    const handleEvent = (table: string) => (p: unknown) => {
      if (!cancelled) applyChange(table, p);
    };
    const channel = supabaseClient
      .channel('club-data-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'students' }, handleEvent('students'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, handleEvent('attendance'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'achievements' }, handleEvent('achievements'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions' }, handleEvent('sessions'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tournament_events' }, handleEvent('tournament_events'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_registrations' }, handleEvent('event_registrations'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'parent_students' }, handleEvent('parent_students'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'club_history' }, handleEvent('club_history'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'club_history_entries' }, handleEvent('club_history_entries'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tournaments' }, handleEvent('tournaments'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tournament_series' }, handleEvent('tournament_series'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, handleEvent('announcements'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'belt_promotions' }, handleEvent('belt_promotions'))
      .subscribe();
    return () => {
      cancelled = true;
      controller.abort();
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
      const previous = students.find((s) => s.id === id);
      const { data, error } = await supabaseClient.from('students').update(rest).eq('id', id).select();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied updating student. Check your account role or apply migration 0023.');
        }
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error('Could not update student. You may not have database permission.');
      }
      // Best-effort belt promotion log when belt rank changes.
      if (rest.belt && previous?.belt && rest.belt !== previous.belt) {
        const { error: promoErr } = await supabaseClient.from('belt_promotions').insert({
          student_id: id,
          from_belt: previous.belt,
          to_belt: rest.belt,
          promoted_at: new Date().toISOString().slice(0, 10),
          created_by: userId || null,
        });
        if (!promoErr) await refetch('belt_promotions');
      }
      await refetch('students');
      return data[0];
    },
    [refetch, students, supabaseClient, userId]
  );
  // Mark a student as a former member: attendance marking stops (the UI hides
  // them from active roster) but their attendance/achievement history stays
  // intact and parents can still view their records.
  const markStudentLeft = React.useCallback(
    async (id) => {
      // Keep parent links intact so parents can still view historical records
      const { data, error } = await supabaseClient.from('students').update({ left_at: new Date().toISOString() }).eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Could not update student status. You may not have database permission.');
      }
      await refetch('students');
    },
    [refetch, supabaseClient]
  );

  // Bring a former member back into the active roster.
  const reinstateStudent = React.useCallback(
    async (id) => {
      const { data, error } = await supabaseClient.from('students').update({ left_at: null }).eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Could not reinstate student. You may not have database permission.');
      }
      await refetch('students');
    },
    [refetch, supabaseClient]
  );

  // Permanent erase of a former member: delete the student row first (FKs
  // use ON DELETE CASCADE) and verify a row was actually removed so we never
  // wipe child history if RLS blocks deleting the student.
  const deleteStudent = React.useCallback(
    async (id) => {
      const { data, error } = await supabaseClient.from('students').delete().eq('id', id).select();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied deleting student. Check your account role or apply migration 0023.');
        }
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error('Could not delete student. You may not have database permission.');
      }
      setStudents((prev) => prev.filter((s) => s.id !== id));
      await Promise.all([
        refetch('profiles'),
        refetch('parent_students'),
        refetch('attendance'),
        refetch('achievements'),
        refetch('event_registrations'),
      ]);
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
        const { data: updData, error } = await query.select();
        if (error) throw error;
        if (!updData || updData.length === 0) {
          throw new Error('Could not update attendance mark. You may not have database permission.');
        }
        await refetch('attendance');
        return;
      }
      throw insErr;
    },
    [refetch, supabaseClient]
  );

  const deleteAttendance = React.useCallback(
    async (id) => {
      const { data, error } = await supabaseClient.from('attendance').delete().eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Could not remove attendance mark. You may not have database permission.');
      }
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
        attendance_records: rows,
      });

      if (error) throw error;
      await refetch('attendance');
    },
    [refetch, supabaseClient]
  );

  const addAchievement = React.useCallback(
    async (a) => {
      const { error } = await supabaseClient.from('achievements').insert(a);
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied adding achievement. If you are an admin, apply migration 0023 in Supabase SQL Editor.');
        }
        throw error;
      }
      await refetch('achievements');
    },
    [refetch, supabaseClient]
  );
  const updateAchievement = React.useCallback(
    async (a) => {
      const { id, ...rest } = a;
      const { data, error } = await supabaseClient.from('achievements').update(rest).eq('id', id).select();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied updating achievement. If you are an admin, apply migration 0023 in Supabase SQL Editor.');
        }
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error('Could not update achievement. You may not have database permission.');
      }
      await refetch('achievements');
    },
    [refetch, supabaseClient]
  );
  const deleteAchievement = React.useCallback(
    async (id) => {
      const { data, error } = await supabaseClient.from('achievements').delete().eq('id', id).select();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied deleting achievement. If you are an admin, apply migration 0023 in Supabase SQL Editor.');
        }
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error('Could not delete achievement. You may not have database permission.');
      }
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
      const { data, error } = await supabaseClient.from('tournaments').update(rest).eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error(
          'Could not update tournament. You may not have database permission — if you are an admin, apply migration 0023 in Supabase SQL Editor.'
        );
      }
      await refetch('tournaments');
      return data[0];
    },
    [refetch, supabaseClient]
  );
  const deleteTournament = React.useCallback(
    async (id) => {
      const { data, error } = await supabaseClient.from('tournaments').delete().eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error(
          'Could not delete tournament. You may not have database permission — if you are an admin, apply migration 0023 in Supabase SQL Editor.'
        );
      }
      await Promise.all([refetch('tournaments'), refetch('tournament_events'), refetch('event_registrations'), refetch('achievements')]);
    },
    [refetch, supabaseClient]
  );

  const addSeries = React.useCallback(
    async (s) => {
      const { data, error } = await supabaseClient.from('tournament_series').insert(s).select().single();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied creating series. If you are an admin, apply migration 0023 in Supabase SQL Editor.');
        }
        throw error;
      }
      await refetch('tournament_series');
      return data;
    },
    [refetch, supabaseClient]
  );

  const updateSeries = React.useCallback(
    async (s) => {
      const { id, ...rest } = s;
      const { data, error } = await supabaseClient.from('tournament_series').update(rest).eq('id', id).select();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied updating series. If you are an admin, apply migration 0023 in Supabase SQL Editor.');
        }
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error(
          'Could not update series. You may not have database permission — if you are an admin, apply migration 0023 in Supabase SQL Editor.'
        );
      }
      await refetch('tournament_series');
      return data[0];
    },
    [refetch, supabaseClient]
  );

  const deleteSeries = React.useCallback(
    async (id) => {
      const { data, error } = await supabaseClient.from('tournament_series').delete().eq('id', id).select();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied deleting series. If you are an admin, apply migration 0023 in Supabase SQL Editor.');
        }
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error(
          'Could not delete series. You may not have database permission — if you are an admin, apply migration 0023 in Supabase SQL Editor.'
        );
      }
      await Promise.all([refetch('tournament_series'), refetch('tournaments')]);
    },
    [refetch, supabaseClient]
  );

  const addEvent = React.useCallback(
    async (e) => {
      const { data, error } = await supabaseClient.from('tournament_events').insert(e).select().single();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied adding event. If you are an admin, apply migration 0023 in Supabase SQL Editor.');
        }
        throw error;
      }
      await refetch('tournament_events');
      return data;
    },
    [refetch, supabaseClient]
  );
  const deleteEvent = React.useCallback(
    async (id) => {
      const { data, error } = await supabaseClient.from('tournament_events').delete().eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error(
          'Could not delete event. You may not have database permission — if you are an admin, apply migration 0023 in Supabase SQL Editor.'
        );
      }
      await Promise.all([refetch('tournament_events'), refetch('event_registrations'), refetch('achievements')]);
    },
    [refetch, supabaseClient]
  );

  const registerForEvent = React.useCallback(
    async (reg) => {
      const { error } = await supabaseClient.from('event_registrations').insert(reg);
      if (error && error.code !== '23505') {
        if (error.code === '42501') {
          throw new Error('Permission denied registering student. If you are an admin, apply migration 0023 in Supabase SQL Editor.');
        }
        throw error;
      }
      await refetch('event_registrations');
    },
    [refetch, supabaseClient]
  );
  const unregisterFromEvent = React.useCallback(
    async (id) => {
      const { data, error } = await supabaseClient.from('event_registrations').delete().eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error(
          'Could not remove student from event. You may not have database permission — if you are an admin, apply migration 0023 in Supabase SQL Editor.'
        );
      }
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
      const { data, error } = await supabaseClient.from('sessions').delete().eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Could not delete session. You may not have database permission.');
      }
      await refetch('sessions');
    },
    [refetch, supabaseClient]
  );
  const updateOwnProfile = React.useCallback(
    async (userId, patch) => {
      const { data, error } = await supabaseClient.from('profiles').update(patch).eq('id', userId).select();
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Could not update profile. You may not have database permission.');
      }
      await refetch('profiles');
    },
    [refetch, supabaseClient]
  );

  const resetParentPassword = React.useCallback(
    async (userId, newPassword) => {
      const target = profiles.find((p) => p.id === userId);
      if (!target) throw new Error('User not found');

      if (['coach', 'captain', 'vice_captain', 'senior_player'].includes(target.role)) {
        const { data, error } = await supabaseClient.rpc('admin_reset_staff_password', {
          target_user_id: userId,
        });
        if (error) throw error;
        return data;
      }

      const { data, error } = await supabaseClient.rpc('admin_reset_parent_password', {
        target_user_id: userId,
        new_password: newPassword || null,
      });
      if (error) throw error;
      return data;
    },
    [supabaseClient, profiles]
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
    async ({ email, name, role, permissions }) => {
      const { error } = await supabaseClient.rpc('admin_create_staff_user', {
        user_email: email.trim(),
        user_name: name.trim(),
        user_role: role,
        user_permissions:
          role === 'senior_player'
            ? permissions || {
                can_mark_attendance: false,
                can_manage_students: false,
                can_add_achievements: false,
                can_register_tournaments: false,
                can_promote_belts: false,
              }
            : null,
      });

      if (error) throw new Error(error.message || 'Could not create staff account');
      await Promise.all([refetch('profiles'), refetch('user_permissions')]);
    },
    [refetch, supabaseClient]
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
      const { error } = await supabaseClient.rpc('admin_delete_user', {
        target_user_id: userId,
      });

      if (error) {
        console.error('Delete user error:', error);
        throw new Error(error.message || 'Could not delete user');
      }

      await Promise.all([refetch('profiles'), refetch('user_permissions')]);
    },
    [refetch, supabaseClient]
  );

  // â”€â”€ Club History â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const addClubYear = React.useCallback(
    async (record) => {
      const { data, error } = await supabaseClient.from('club_history').insert(record).select().single();
      if (error) {
        if (error.code === '23505') {
          throw new Error(`A history record for ${record.year} already exists.`);
        }
        if (error.code === '42501') {
          throw new Error('Permission denied adding club history. Only coaching staff can edit history.');
        }
        throw error;
      }
      await refetch('club_history');
      return data;
    },
    [refetch, supabaseClient]
  );

  const updateClubYear = React.useCallback(
    async (record) => {
      const { id, ...rest } = record;
      const { data, error } = await supabaseClient
        .from('club_history')
        .update({ ...rest, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select();
      if (error) {
        if (error.code === '23505') {
          throw new Error(`A history record for ${record.year} already exists.`);
        }
        if (error.code === '42501') {
          throw new Error('Permission denied updating club history. Only coaching staff can edit history.');
        }
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error('Could not update year record. It may have been deleted or you lack permission.');
      }
      await refetch('club_history');
    },
    [refetch, supabaseClient]
  );

  const deleteClubYear = React.useCallback(
    async (id) => {
      const { data, error } = await supabaseClient.from('club_history').delete().eq('id', id).select();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied deleting club history. Only coaching staff can edit history.');
        }
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error('Could not delete year record. It may have been deleted or you lack permission.');
      }
      await Promise.all([refetch('club_history'), refetch('club_history_entries')]);
    },
    [refetch, supabaseClient]
  );

  const addClubHistoryEntry = React.useCallback(
    async (entry) => {
      const { data, error } = await supabaseClient.from('club_history_entries').insert(entry).select().single();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied adding history entry. Only coaching staff can edit history.');
        }
        throw error;
      }
      await refetch('club_history_entries');
      return data;
    },
    [refetch, supabaseClient]
  );

  const updateClubHistoryEntry = React.useCallback(
    async (entry) => {
      const { id, ...rest } = entry;
      const { data, error } = await supabaseClient.from('club_history_entries').update(rest).eq('id', id).select();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied updating history entry. Only coaching staff can edit history.');
        }
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error('Could not update history entry. It may have been deleted or you lack permission.');
      }
      await refetch('club_history_entries');
    },
    [refetch, supabaseClient]
  );

  const deleteClubHistoryEntry = React.useCallback(
    async (id) => {
      const { data, error } = await supabaseClient.from('club_history_entries').delete().eq('id', id).select();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied deleting history entry. Only coaching staff can edit history.');
        }
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error('Could not delete history entry. It may have been deleted or you lack permission.');
      }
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

  // === PARENT CHANGE REQUEST FUNCTIONS ===

  const submitChildInfoChange = React.useCallback(
    async (studentId: string, fieldName: string, newValue: string) => {
      const { data, error } = await supabaseClient.rpc('submit_child_info_change', {
        p_student_id: studentId,
        p_field_name: fieldName,
        p_new_value: newValue,
      });
      if (error) throw new Error(error.message || 'Could not submit change request');

      // If it was applied immediately, refetch students
      if (data?.applied_immediately) {
        await refetch('students');
      }

      return data;
    },
    [refetch, supabaseClient]
  );

  const getMyChangeRequests = React.useCallback(async () => {
    const { data, error } = await supabaseClient.rpc('get_my_change_requests');
    if (error) throw new Error(error.message || 'Could not fetch change requests');
    return data || [];
  }, [supabaseClient]);

  const getAllChangeRequests = React.useCallback(
    async (status?: string | null) => {
      const { data, error } = await supabaseClient.rpc('get_all_change_requests', {
        p_status: status || null,
      });
      if (error) throw new Error(error.message || 'Could not fetch change requests');
      return data || [];
    },
    [supabaseClient]
  );

  const approveChangeRequest = React.useCallback(
    async (requestId: string, reviewerNotes?: string) => {
      const { data, error } = await supabaseClient.rpc('approve_change_request', {
        p_request_id: requestId,
        p_reviewer_notes: reviewerNotes || null,
      });
      if (error) throw new Error(error.message || 'Could not approve change request');
      await refetch('students');
      return data;
    },
    [refetch, supabaseClient]
  );

  const rejectChangeRequest = React.useCallback(
    async (requestId: string, reviewerNotes?: string) => {
      const { data, error } = await supabaseClient.rpc('reject_change_request', {
        p_request_id: requestId,
        p_reviewer_notes: reviewerNotes || null,
      });
      if (error) throw new Error(error.message || 'Could not reject change request');
      return data;
    },
    [supabaseClient]
  );

  // ── Announcements ──────────────────────────────────────────────────────────

  const addAnnouncement = React.useCallback(
    async (payload) => {
      const { data, error } = await supabaseClient
        .from('announcements')
        .insert({ ...payload, created_by: userId || null })
        .select()
        .single();
      if (error) {
        if (error.code === '42P01') {
          throw new Error('Announcements table is missing. Apply migration 0027 in Supabase SQL Editor.');
        }
        if (error.code === '42501') {
          throw new Error('Permission denied posting announcement. Only coaching staff can manage announcements.');
        }
        throw error;
      }
      await refetch('announcements');
      return data;
    },
    [refetch, supabaseClient, userId]
  );

  const updateAnnouncement = React.useCallback(
    async (payload) => {
      const { id, ...rest } = payload;
      const { data, error } = await supabaseClient
        .from('announcements')
        .update({ ...rest, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied updating announcement. Only coaching staff can manage announcements.');
        }
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error('Could not update announcement. It may have been deleted or you lack permission.');
      }
      await refetch('announcements');
    },
    [refetch, supabaseClient]
  );

  const deleteAnnouncement = React.useCallback(
    async (id) => {
      const { data, error } = await supabaseClient.from('announcements').delete().eq('id', id).select();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied deleting announcement. Only coaching staff can manage announcements.');
        }
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error('Could not delete announcement. It may have been deleted or you lack permission.');
      }
      await refetch('announcements');
    },
    [refetch, supabaseClient]
  );

  // ── Belt Promotions ────────────────────────────────────────────────────────

  const addBeltPromotion = React.useCallback(
    async (payload) => {
      const { data, error } = await supabaseClient
        .from('belt_promotions')
        .insert({ ...payload, created_by: userId || null })
        .select()
        .single();
      if (error) {
        if (error.code === '42P01') {
          throw new Error('Belt grading history table is missing. Apply migration 0027 in Supabase SQL Editor.');
        }
        if (error.code === '42501') {
          throw new Error('Permission denied logging belt promotion. Only coaching staff can manage grading records.');
        }
        throw error;
      }
      await refetch('belt_promotions');
      return data;
    },
    [refetch, supabaseClient, userId]
  );

  const deleteBeltPromotion = React.useCallback(
    async (id) => {
      const { data, error } = await supabaseClient.from('belt_promotions').delete().eq('id', id).select();
      if (error) {
        if (error.code === '42501') {
          throw new Error('Permission denied deleting grading record. Only coaching staff can manage grading records.');
        }
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error('Could not delete grading record. It may have been deleted or you lack permission.');
      }
      await refetch('belt_promotions');
    },
    [refetch, supabaseClient]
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
    updateSeries,
    deleteSeries,
    addEvent,
    deleteEvent,
    registerForEvent,
    unregisterFromEvent,
    addSession,
    deleteSession,
    updateOwnProfile,
    resetParentPassword,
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
    announcements,
    addAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    beltPromotions,
    addBeltPromotion,
    deleteBeltPromotion,
    // Admin panel functions
    getAllUsers,
    promoteToAdmin,
    revokeAdmin,
    toggleAccountStatus,
    changeUserRole,
    getActivityHistory,
    // Parent change request functions
    submitChildInfoChange,
    getMyChangeRequests,
    getAllChangeRequests,
    approveChangeRequest,
    rejectChangeRequest,
  };
}

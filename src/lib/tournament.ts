// Registrations + achievements for one event — used by the roster card to
// show who's signed up and whether their result has been entered yet.
export function rosterForEvent(eventId, registrations, students) {
  const studentMap = new Map((Array.isArray(students) ? students : []).map((s) => [s.id, s]));
  return (Array.isArray(registrations) ? registrations : [])
    .filter((r) => r.event_id === eventId)
    .map((r) => ({ registration: r, student: studentMap.get(r.student_id) }))
    .filter((r) => r.student);
}

// Medal summary for one tournament instance — powers the Tournament
// Analytics card on the tournament detail page.
export function tournamentAnalytics(tournamentId, events, registrations, achievements) {
  const evs = (Array.isArray(events) ? events : []).filter((e) => e.tournament_id === tournamentId);
  const evIds = new Set(evs.map((e) => e.id));
  const results = (Array.isArray(achievements) ? achievements : []).filter((a) => a.tournament_id === tournamentId);
  const regsByEvent = new Map<string, number>();
  const registeredIds = new Set();
  (Array.isArray(registrations) ? registrations : []).forEach((r) => {
    if (!evIds.has(r.event_id)) return;
    registeredIds.add(r.student_id);
    regsByEvent.set(r.event_id, (regsByEvent.get(r.event_id) || 0) + 1);
  });
  const resultsByEvent = new Map<string, typeof results>();
  const medals = { Gold: 0, Silver: 0, Bronze: 0 };
  results.forEach((a) => {
    if (medals[a.placement] !== undefined) medals[a.placement]++;
    const list = resultsByEvent.get(a.event_id);
    if (list) list.push(a);
    else resultsByEvent.set(a.event_id, [a]);
  });
  const byEvent = evs.map((e) => {
    const evResults = resultsByEvent.get(e.id) || [];
    const evMedals = { Gold: 0, Silver: 0, Bronze: 0 };
    evResults.forEach((a) => {
      if (evMedals[a.placement] !== undefined) evMedals[a.placement]++;
    });
    return {
      event: e,
      registered: regsByEvent.get(e.id) || 0,
      results: evResults.length,
      medals: evMedals,
    };
  });
  return { events: evs.length, participants: registeredIds.size, results: results.length, medals, byEvent };
}

// One row per year this series has an instance for — powers the Series
// (cross-year) analytics page, e.g. "Senior School Championship" 26→27→28.
export function seriesYearlyStats(seriesId, tournaments, events, registrations, achievements) {
  return (Array.isArray(tournaments) ? tournaments : [])
    .filter((t) => t.series_id === seriesId)
    .map((t) => ({ tournament: t, ...tournamentAnalytics(t.id, events, registrations, achievements) }))
    .sort((a, b) => (a.tournament.date || '').localeCompare(b.tournament.date || ''));
}

// Formats a Date using its LOCAL calendar fields (no UTC conversion) —
// unlike `d.toISOString().slice(0,10)`, which silently rolls the date back
// a day for any timezone ahead of UTC (e.g. Sri Lanka, UTC+5:30). Every
// place in this app that needs "today" or does date-shifting arithmetic
// should go through this, not toISOString.

export interface MedalTotals {
  Gold: number;
  Silver: number;
  Bronze: number;
  total: number;
  podiumCount: number;
}

export function buildMedalIndex(achievements) {
  const byTournament = new Map<string, { Gold: number; Silver: number; Bronze: number; total: number }>();
  const totals: MedalTotals = { Gold: 0, Silver: 0, Bronze: 0, total: 0, podiumCount: 0 };
  (Array.isArray(achievements) ? achievements : []).forEach((a) => {
    if (!a) return;
    totals.total += 1;
    const isGold = a.placement === 'Gold';
    const isSilver = a.placement === 'Silver';
    const isBronze = a.placement === 'Bronze';
    if (isGold) totals.Gold += 1;
    else if (isSilver) totals.Silver += 1;
    else if (isBronze) totals.Bronze += 1;
    if (isGold || isSilver || isBronze) totals.podiumCount += 1;

    const tid = a.tournament_id;
    if (!tid) return;
    let bucket = byTournament.get(tid);
    if (!bucket) {
      bucket = { Gold: 0, Silver: 0, Bronze: 0, total: 0 };
      byTournament.set(tid, bucket);
    }
    bucket.total += 1;
    if (isGold) bucket.Gold += 1;
    else if (isSilver) bucket.Silver += 1;
    else if (isBronze) bucket.Bronze += 1;
  });
  return { byTournament, totals };
}

export function buildLeaderboard(students, achievements, filters: { year?: string; level?: string; includeZero?: boolean } = {}) {
  const { year = 'all', level = 'all', includeZero = false } = filters;
  const studentMap = new Map((Array.isArray(students) ? students : []).filter(Boolean).map((s) => [s.id, s]));
  const stats = new Map<
    string,
    { student: unknown; medals: { Gold: number; Silver: number; Bronze: number }; total: number; achievementsCount: number }
  >();

  (Array.isArray(achievements) ? achievements : []).forEach((a) => {
    if (!a?.student_id) return;
    if (year !== 'all' && !(typeof a.date === 'string' && a.date.startsWith(year))) return;
    if (level !== 'all' && a.level !== level) return;
    const student = studentMap.get(a.student_id);
    if (!student) return;
    let row = stats.get(a.student_id);
    if (!row) {
      row = { student, medals: { Gold: 0, Silver: 0, Bronze: 0 }, total: 0, achievementsCount: 0 };
      stats.set(a.student_id, row);
    }
    row.achievementsCount += 1;
    if (a.placement === 'Gold' || a.placement === 'Silver' || a.placement === 'Bronze') {
      row.medals[a.placement] += 1;
      row.total += 1;
    }
  });

  return Array.from(stats.values())
    .filter((r) => includeZero || r.total > 0)
    .sort(
      (a, b) =>
        b.medals.Gold - a.medals.Gold ||
        b.medals.Silver - a.medals.Silver ||
        b.medals.Bronze - a.medals.Bronze ||
        b.achievementsCount - a.achievementsCount
    );
}

export type TournamentStatus = 'upcoming' | 'today' | 'past' | 'unscheduled';

export function tournamentStatus(tournament, todayIso: string): TournamentStatus {
  const raw = tournament?.date;
  if (!raw || typeof raw !== 'string') return 'unscheduled';
  const d = raw.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return 'unscheduled';
  if (d > todayIso) return 'upcoming';
  if (d === todayIso) return 'today';
  return 'past';
}

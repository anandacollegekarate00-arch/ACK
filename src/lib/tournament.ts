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

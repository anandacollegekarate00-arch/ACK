import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  statsFor,
  monthlySeries,
  clubTrendSeries,
  clubTrendInsights,
  attendanceYears,
  attendanceBreakdown,
  periodRange,
  formatPeriodLabel,
  dailyRateSeries,
  monthlyRateSeriesForYear,
  monthlyRateSeriesRolling,
  yearlyRateSeries,
  studentAbsenceStatus,
  sessionsForDate,
  dayBreakdown,
} from '../attendance';
import { downloadCSV, parseCSV, normalizeISODate, csvToStudents } from '../csv';
import { rosterForEvent, tournamentAnalytics, seriesYearlyStats } from '../tournament';
import { computeNotifications } from '../../features/notifications';
import { generateQrMatrix, qrEncodeBytes, QR_MAX_BYTES, QR_SIZE } from '../qr';
import { createStudentCardsPdf, createStudentCardSheetsPdf } from '../studentCards';
import type { AttendanceRecord, Session, Student } from '../../types';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('stress & scale tests', () => {
  const numStudents = 1000;
  const numAttendance = 50000;
  const numAchievements = 5000;
  const numTournaments = 200;

  const students: Student[] = Array.from({ length: numStudents }, (_, i) => ({
    id: `stu-${i}`,
    admission_id: `ACK-2026-${String(i + 1).padStart(4, '0')}`,
    name: `Student ${i}`,
    full_name: `Full Name Student ${i}`,
    belt: 'White (10th Kyu)',
    dob: '2012-01-15',
    grade: String((i % 13) + 1),
    join_date: '2024-01-01',
    left_at: i % 20 === 0 ? '2025-12-01T00:00:00Z' : null,
  })) as Student[];

  const sessions: Session[] = [
    { id: 'sess-1', name: 'Morning Practice', days: [1, 3, 5], time: '06:30' },
    { id: 'sess-2', name: 'Evening Kata', days: [2, 4, 6], time: '16:00' },
  ] as Session[];

  const statuses = ['present', 'present', 'present', 'late', 'absent'] as const;
  const attendance: AttendanceRecord[] = Array.from({ length: numAttendance }, (_, i) => {
    const year = 2024 + (i % 3);
    const month = String((i % 12) + 1).padStart(2, '0');
    const day = String((i % 28) + 1).padStart(2, '0');
    return {
      id: `att-${i}`,
      student_id: `stu-${i % numStudents}`,
      date: `${year}-${month}-${day}`,
      session_id: i % 2 === 0 ? 'sess-1' : 'sess-2',
      status: statuses[i % statuses.length],
    };
  }) as AttendanceRecord[];

  const achievements = Array.from({ length: numAchievements }, (_, i) => ({
    id: `ach-${i}`,
    student_id: `stu-${i % numStudents}`,
    tournament_id: `tour-${i % numTournaments}`,
    event_id: `ev-${i % (numTournaments * 2)}`,
    title: `Event ${i}`,
    placement: (['Gold', 'Silver', 'Bronze', 'Participant', 'UnknownRank'] as const)[i % 5],
    date: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
  }));

  const tournaments = Array.from({ length: numTournaments }, (_, i) => ({
    id: `tour-${i}`,
    series_id: `ser-${i % 10}`,
    name: `Tournament ${i}`,
    date: `2026-${String((i % 12) + 1).padStart(2, '0')}-15`,
  }));

  const events = Array.from({ length: numTournaments * 2 }, (_, i) => ({
    id: `ev-${i}`,
    tournament_id: `tour-${i % numTournaments}`,
    name: `Division ${i}`,
  }));

  const registrations = Array.from({ length: 4000 }, (_, i) => ({
    id: `reg-${i}`,
    event_id: `ev-${i % events.length}`,
    student_id: `stu-${i % numStudents}`,
  }));

  it('handles 50k attendance records across trend and series helpers rapidly without NaN', () => {
    const t0 = performance.now();
    const daily = dailyRateSeries(attendance, 30);
    const monthlyRoll = monthlyRateSeriesRolling(attendance);
    const monthlyYr = monthlyRateSeriesForYear(attendance, '2026');
    const yearly = yearlyRateSeries(attendance);
    const clubW = clubTrendSeries(attendance, 'weekly');
    const clubM = clubTrendSeries(attendance, 'monthly');
    const clubY = clubTrendSeries(attendance, 'yearly');
    const years = attendanceYears(attendance);
    const bd = attendanceBreakdown(attendance);
    const dayB = dayBreakdown(attendance, '2026-01-01', 'sess-1');
    const elapsed = performance.now() - t0;

    expect(elapsed).toBeLessThan(2000);
    expect(daily).toHaveLength(30);
    expect(monthlyRoll).toHaveLength(12);
    expect(monthlyYr).toHaveLength(12);
    expect(yearly.length).toBeGreaterThanOrEqual(1);
    expect(years.length).toBe(3);
    expect(bd.total).toBe(numAttendance);
    expect(Number.isFinite(bd.rate)).toBe(true);
    expect(Number.isFinite(dayB.rate)).toBe(true);
    for (const s of [daily, monthlyRoll, monthlyYr, yearly, clubW, clubM, clubY]) {
      for (const p of s) {
        expect(Number.isFinite(p.rate)).toBe(true);
        expect(p.label).toBeTruthy();
      }
    }
  });

  it('uses session.name (never undefined) in clubTrendInsights', () => {
    const skewedAtt: AttendanceRecord[] = [
      ...Array.from({ length: 20 }, (_, i) => ({
        id: `m-${i}`,
        student_id: `stu-${i}`,
        date: '2026-05-01',
        session_id: 'sess-1',
        status: 'present' as const,
      })),
      ...Array.from({ length: 20 }, (_, i) => ({
        id: `e-${i}`,
        student_id: `stu-${i}`,
        date: '2026-05-02',
        session_id: 'sess-2',
        status: 'absent' as const,
      })),
    ] as AttendanceRecord[];
    const series = clubTrendSeries(skewedAtt, 'monthly');
    const insights = clubTrendInsights(skewedAtt, sessions, students.slice(0, 20), series);
    expect(insights.length).toBeGreaterThan(0);
    for (const ins of insights) {
      expect(ins.text).not.toContain('undefined');
    }
    expect(insights.some((i) => i.text.includes('Morning Practice'))).toBe(true);
  });

  it('computes tournamentAnalytics and seriesYearlyStats rapidly on 200 tournaments', () => {
    const t0 = performance.now();
    const sStats = seriesYearlyStats('ser-0', tournaments, events, registrations, achievements);
    const tStat = tournamentAnalytics('tour-0', events, registrations, achievements);
    const roster = rosterForEvent('ev-0', registrations, students);
    const elapsed = performance.now() - t0;

    expect(elapsed).toBeLessThan(500);
    expect(sStats.length).toBeGreaterThan(0);
    expect(tStat.events).toBe(2);
    expect(roster.length).toBeGreaterThan(0);
  });

  it('computes notifications rapidly on 5k achievements and 50k attendance rows', () => {
    const t0 = performance.now();
    const items = computeNotifications(students, attendance, achievements);
    const elapsed = performance.now() - t0;
    expect(elapsed).toBeLessThan(1000);
    expect(items.length).toBeGreaterThan(0);
  });

  it('parses and converts a 2,000-row CSV rapidly', () => {
    const lines = ['Name,DOB,Belt,Grade,Guardian Name,Phone'];
    for (let i = 0; i < 2000; i++) {
      lines.push(`"Player, #${i}",2012-03-14,Yellow,7,"Parent ${i}",077000${String(i).padStart(4, '0')}`);
    }
    const t0 = performance.now();
    const rows = parseCSV(lines.join('\r\n'));
    const { valid, skipped } = csvToStudents(rows[0], rows.slice(1), []);
    const elapsed = performance.now() - t0;
    expect(elapsed).toBeLessThan(1000);
    expect(valid).toHaveLength(2000);
    expect(skipped).toHaveLength(0);
  });
});

describe('fuzz & edge-case resilience', () => {
  it('survives malformed/null/undefined attendance dates without crashing or NaN', () => {
    const bad = [
      { id: '1', student_id: 's1', date: null, status: 'present' },
      { id: '2', student_id: 's1', date: undefined, status: 'absent' },
      { id: '3', student_id: 's1', date: '', status: 'late' },
      { id: '4', student_id: 's1', date: 'not-a-date', status: 'present' },
      { id: '5', student_id: 's1', date: '2026-13-45', status: 'present' },
      { id: '6', student_id: 's1', date: '2026-00-10', status: 'present' },
    ] as unknown as AttendanceRecord[];

    expect(() => statsFor('s1', bad)).not.toThrow();
    expect(() => monthlySeries('s1', bad)).not.toThrow();
    expect(() => clubTrendSeries(bad, 'weekly')).not.toThrow();
    expect(() => clubTrendSeries(bad, 'monthly')).not.toThrow();
    expect(() => clubTrendSeries(bad, 'yearly')).not.toThrow();
    expect(() => attendanceYears(bad)).not.toThrow();
    expect(() => dailyRateSeries(bad, 7)).not.toThrow();
    expect(() => monthlyRateSeriesForYear(bad, '2026')).not.toThrow();
    expect(() => monthlyRateSeriesRolling(bad)).not.toThrow();
    expect(() => yearlyRateSeries(bad)).not.toThrow();
    expect(studentAbsenceStatus(bad, 's1', '')).toBeNull();
    expect(studentAbsenceStatus(bad, 's1', 'not-a-date')).toBeNull();

    const monthlyTrend = clubTrendSeries(bad, 'monthly');
    for (const p of monthlyTrend) {
      expect(p.label).toBeTruthy();
      expect(Number.isFinite(p.rate)).toBe(true);
    }
  });

  it('handles empty or invalid anchorIso in periodRange and formatPeriodLabel', () => {
    expect(periodRange('day', '')).toBeNull();
    expect(periodRange('week', 'invalid')).toBeNull();
    expect(periodRange('month', null as unknown as string)).toBeNull();
    expect(formatPeriodLabel('day', '')).toBe('Invalid date');
    expect(formatPeriodLabel('week', 'bad')).toBe('Invalid date');
    expect(formatPeriodLabel('all', '')).toBe('All Time');
  });

  it('handles malformed session rows in sessionsForDate', () => {
    const badSessions = [
      { id: '1', name: 'Bad', days: null, time: null },
      { id: '2', name: 'Good', days: [0, 1, 2, 3, 4, 5, 6], time: '08:00' },
    ] as unknown as Session[];
    const res = sessionsForDate(badSessions, '2026-08-15');
    expect(res).toHaveLength(1);
    expect(res[0].name).toBe('Good');
    expect(sessionsForDate(badSessions, '')).toEqual([]);
  });

  it('rejects impossible ISO dates in normalizeISODate', () => {
    expect(normalizeISODate('2026-02-31')).toBe('');
    expect(normalizeISODate('2026-02-29')).toBe('');
    expect(normalizeISODate('2024-02-29')).toBe('2024-02-29'); // leap year
    expect(normalizeISODate('2026-13-01')).toBe('');
    expect(normalizeISODate('2026-04-31')).toBe('');
    expect(normalizeISODate('2026-00-15')).toBe('');
  });

  it('neutralizes CSV formula injection in downloadCSV', async () => {
    let capturedBlob: Blob | null = null;
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    const origDocument = globalThis.document;
    const clickSpy = vi.fn();
    const removeSpy = vi.fn();
    const fakeAnchor = { href: '', download: '', click: clickSpy, remove: removeSpy };
    globalThis.document = {
      createElement: vi.fn(() => fakeAnchor),
      body: { appendChild: vi.fn() },
    } as unknown as Document;
    URL.createObjectURL = vi.fn((b: Blob) => {
      capturedBlob = b;
      return 'blob:test';
    });
    URL.revokeObjectURL = vi.fn();

    downloadCSV('test.csv', ['Name', 'Formula1', 'Formula2', 'Formula3', 'Formula4'], [['Safe', '=CMD()', '+1+1', '@SUM(A1)', '-100']]);
    expect(clickSpy).toHaveBeenCalled();
    expect(capturedBlob).not.toBeNull();
    const text = await capturedBlob!.text();
    expect(text).toContain("'=CMD()");
    expect(text).toContain("'+1+1");
    expect(text).toContain("'@SUM(A1)");
    expect(text).toContain("'-100");

    URL.createObjectURL = origCreateObjectURL;
    URL.revokeObjectURL = origRevokeObjectURL;
    globalThis.document = origDocument;
  });

  it('survives null/non-array inputs in csvToStudents', () => {
    expect(csvToStudents(null, null, null)).toEqual({ valid: [], skipped: [] });
    const res = csvToStudents(['Name', 'DOB'], [null, ['Alice', '2012-01-01']], [null]);
    expect(res.valid).toEqual([expect.objectContaining({ name: 'Alice', dob: '2012-01-01' })]);
    expect(res.skipped).toHaveLength(1);
    expect(res.skipped[0].row).toBe(2);
  });

  it('survives unclosed quotes and null dates in parseCSV and computeNotifications', () => {
    expect(() => parseCSV('"unclosed quote,field\nnext')).not.toThrow();
    expect(() =>
      computeNotifications(
        [{ id: 's1', name: 'Alice', left_at: null }],
        [{ id: 'a1', student_id: 's1', date: null, status: 'absent' }],
        [{ id: 'ach1', student_id: 's1', title: 'Gold Medal', date: null }]
      )
    ).not.toThrow();
  });

  it('handles tournament helpers with null/undefined collections', () => {
    expect(rosterForEvent('e1', null, null)).toEqual([]);
    expect(tournamentAnalytics('t1', null, null, null)).toEqual({
      events: 0,
      participants: 0,
      results: 0,
      medals: { Gold: 0, Silver: 0, Bronze: 0 },
      byEvent: [],
    });
    expect(seriesYearlyStats('s1', null, null, null, null)).toEqual([]);
  });

  it('enforces QR byte capacity including multi-byte UTF-8 safely', () => {
    expect(generateQrMatrix('')).toHaveLength(QR_SIZE);
    expect(generateQrMatrix('A'.repeat(QR_MAX_BYTES))).toHaveLength(QR_SIZE);
    expect(() => qrEncodeBytes('A'.repeat(QR_MAX_BYTES + 1))).toThrow();
    // Sinhala characters take 3 UTF-8 bytes each: 9 chars = 27 bytes > 25 max
    expect(() => qrEncodeBytes('අනන්දකොලේ')).toThrow();
  });

  it('rejects empty or corrupt PNG bytes in PDF card builders without silent corruption', async () => {
    const sampleCard = {
      studentId: 's-1',
      fullName: 'Bad Card',
      grade: '7',
      admissionId: 'ACK-2026-001',
    };
    await expect(createStudentCardsPdf([sampleCard], { renderFront: async () => new Uint8Array([]) })).rejects.toThrow();
    await expect(createStudentCardSheetsPdf([sampleCard], { renderFront: async () => new Uint8Array([1, 2, 3]) })).rejects.toThrow();
  });
});

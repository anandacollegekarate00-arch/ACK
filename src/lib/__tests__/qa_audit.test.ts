import { describe, it, expect } from 'vitest';
import { splitNames, joinNames, splitCaptains, joinCaptains, parseLeaderEntry, formatLeaderEntry } from '../../features/profile';
import { attendanceBreakdown, dailyRateSeries, monthlyRateSeriesForYear, yearlyRateSeries, studentAbsenceStatus } from '../attendance';
import { getErrorMessage } from '../errors';
import type { AttendanceRecord } from '../../types';

describe('QA Audit — Club History leadership helpers', () => {
  it('handles empty, null, undefined, and whitespace inputs safely', () => {
    expect(splitNames(null)).toEqual([]);
    expect(splitNames(undefined)).toEqual([]);
    expect(splitNames('')).toEqual([]);
    expect(splitNames('   ,  & \n  ')).toEqual([]);
    expect(joinNames([])).toBeNull();
    expect(joinNames(['', '   '])).toBeNull();
    expect(splitCaptains(null)).toEqual(['', '']);
    expect(joinCaptains('', '   ')).toBeNull();
  });

  it('splits and rejoins two captains reliably', () => {
    expect(joinCaptains(' Kavindu Perera ', ' Nimal Silva ')).toBe('Kavindu Perera, Nimal Silva');
    expect(splitCaptains('Kavindu Perera, Nimal Silva')).toEqual(['Kavindu Perera', 'Nimal Silva']);
    expect(splitCaptains('Kavindu Perera & Nimal Silva')).toEqual(['Kavindu Perera', 'Nimal Silva']);
    expect(splitCaptains('Solo Captain')).toEqual(['Solo Captain', '']);
  });

  it('supports multiple vice captains and assistant coaches with mixed delimiters', () => {
    const raw = 'Kasun Bandara, Ruwan Fernando & Chamara Jayasinghe\nSahan Wijesekera';
    const parsed = splitNames(raw);
    expect(parsed).toEqual(['Kasun Bandara', 'Ruwan Fernando', 'Chamara Jayasinghe', 'Sahan Wijesekera']);
    expect(joinNames(parsed)).toBe('Kasun Bandara, Ruwan Fernando, Chamara Jayasinghe, Sahan Wijesekera');
  });

  it('preserves a single vice captain or assistant coach cleanly', () => {
    expect(splitNames('Sensei Aruna')).toEqual(['Sensei Aruna']);
    expect(joinNames(['Sensei Aruna', ''])).toBe('Sensei Aruna');
  });

  it('parses and formats optional contact details alongside leader names', () => {
    expect(formatLeaderEntry({ name: 'Kavindu Perera', contact: '077 123 4567' })).toBe('Kavindu Perera (077 123 4567)');
    expect(formatLeaderEntry({ name: 'Kavindu Perera', contact: '' })).toBe('Kavindu Perera');
    expect(parseLeaderEntry('Kavindu Perera (077 123 4567)')).toEqual({ name: 'Kavindu Perera', contact: '077 123 4567' });
    expect(parseLeaderEntry('Kavindu Perera')).toEqual({ name: 'Kavindu Perera', contact: '' });
    expect(parseLeaderEntry(null)).toEqual({ name: '', contact: '' });
  });
});

describe('QA Audit — Analytics with temporary & corrupted data', () => {
  const dirtyAttendance = [
    { id: '1', student_id: 's1', date: '2026-12-20', session_id: 'sess-a', status: 'present' },
    { id: '2', student_id: 's2', date: '2026-12-20', session_id: null, status: 'late' },
    { id: '3', student_id: 's3', date: '2026-12-21', session_id: 'sess-a', status: 'absent' },
    { id: '4', student_id: 's4', date: 'invalid-date', session_id: 'sess-a', status: 'present' },
    { id: '5', student_id: null, date: '2026-12-21', session_id: 'sess-a', status: 'present' },
    { id: '6', student_id: 's1', date: null, session_id: 'sess-a', status: 'present' },
    { id: '7', student_id: 's1', date: '2026-12-22', session_id: 'sess-a', status: 'unknown_status' },
    { id: '8', student_id: 's1', date: '2099-01-01', session_id: 'sess-a', status: 'present' },
  ] as unknown as AttendanceRecord[];

  it('returns zeroed breakdown without NaN for empty input', () => {
    const empty = attendanceBreakdown([]);
    expect(empty.total).toBe(0);
    expect(empty.rate).toBe(0);
    expect(Number.isNaN(empty.rate)).toBe(false);
  });

  it('computes breakdown safely even with malformed records', () => {
    const b = attendanceBreakdown(dirtyAttendance);
    expect(Number.isFinite(b.rate)).toBe(true);
    expect(b.present).toBeGreaterThanOrEqual(0);
    expect(b.late).toBeGreaterThanOrEqual(0);
    expect(b.absent).toBeGreaterThanOrEqual(0);
  });

  it('generates daily, monthly, and yearly trend series without NaN or crashes', () => {
    const daily = dailyRateSeries(dirtyAttendance, 7);
    const monthly = monthlyRateSeriesForYear(dirtyAttendance, '2026');
    const yearly = yearlyRateSeries(dirtyAttendance);
    expect(daily.length).toBe(7);
    expect(monthly.length).toBe(12);
    for (const pt of [...daily, ...monthly, ...yearly]) {
      expect(Number.isFinite(pt.rate)).toBe(true);
      expect(pt.rate).toBeGreaterThanOrEqual(0);
      expect(pt.rate).toBeLessThanOrEqual(100);
    }
  });

  it('handles studentAbsenceStatus for never-attended and valid students', () => {
    expect(studentAbsenceStatus([], 'never-seen', '2026-12-25')).toBeNull();
    const valid = studentAbsenceStatus(
      [{ id: 'a1', student_id: 's1', date: '2026-12-01', session_id: 'sess-a', status: 'present' } as AttendanceRecord],
      's1',
      '2026-12-25'
    );
    expect(valid).not.toBeNull();
    expect(valid!.days).toBe(24);
    expect(valid!.lastAttended).toBe('2026-12-01');
  });
});

describe('QA Audit — Database error formatting', () => {
  it('extracts clear messages from Supabase/PostgREST error shapes', () => {
    expect(getErrorMessage({ message: 'duplicate key value violates unique constraint' }, 'fallback')).toBe(
      'duplicate key value violates unique constraint'
    );
    expect(getErrorMessage(new Error('Permission denied'), 'fallback')).toBe('Permission denied');
    expect(getErrorMessage(null, 'fallback')).toBe('fallback');
    expect(getErrorMessage({}, 'fallback')).toBe('fallback');
  });
});

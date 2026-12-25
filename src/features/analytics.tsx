import React from 'react';
import { Trophy, Check, Clock, AlertTriangle, TrendingUp, XCircle, Download } from '../icons';
import { DonutChart, TrendBarChart } from '../components/charts';
import { Avatar, Card, StatCard } from '../components/ui';
import { ROYAL, GOLD, SUCCESS, DANGER, WARNING } from '../lib/theme';
import { todayISO, ymd } from '../lib/dates';
import { displayName } from '../lib/identity';
import { downloadCSV } from '../lib/csv';
import {
  attendanceBreakdown,
  dailyRateSeries,
  monthlyRateSeriesForYear,
  yearlyRateSeries,
  ABSENCE_ALERT_DAYS,
  studentAbsenceStatus,
} from '../lib/attendance';

type Timeframe = '7d' | '30d' | 'year' | 'all';
type PlayerMetric = 'attendance' | 'medals' | 'participation';

const TIMEFRAME_OPTIONS: { id: Timeframe; label: string; caption: string }[] = [
  { id: '7d', label: '7D', caption: 'Daily · Last 7 days' },
  { id: '30d', label: '30D', caption: 'Daily · Last 30 days' },
  { id: 'year', label: 'Year', caption: 'Monthly · This year' },
  { id: 'all', label: 'All', caption: 'Yearly · All time' },
];

const METRIC_OPTIONS: { id: PlayerMetric; label: string }[] = [
  { id: 'attendance', label: 'Attendance' },
  { id: 'medals', label: 'Medals' },
  { id: 'participation', label: 'Events' },
];

function timeframeStart(tf: Timeframe, todayIso: string): string | null {
  if (tf === 'all') return null;
  if (tf === 'year') return `${todayIso.slice(0, 4)}-01-01`;
  const [y, m, d] = todayIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - (tf === '7d' ? 6 : 29));
  return ymd(dt);
}

export function AnalyticsView({ students, attendance, sessions, achievements, eventRegistrations, openStudent }) {
  const [sessionId, setSessionId] = React.useState('all');
  const [timeframe, setTimeframe] = React.useState<Timeframe>('30d');
  const [playerMetric, setPlayerMetric] = React.useState<PlayerMetric>('attendance');

  const today = todayISO();
  const currentYear = today.slice(0, 4);

  const sessionScoped = React.useMemo(
    () => attendance.filter((a) => sessionId === 'all' || (a?.session_id || null) === sessionId),
    [attendance, sessionId]
  );

  // Single unified slice driven by the top filter bar.
  const scoped = React.useMemo(() => {
    const start = timeframeStart(timeframe, today);
    return sessionScoped.filter((a) => !start || (typeof a?.date === 'string' && a.date >= start && a.date <= today));
  }, [sessionScoped, timeframe, today]);

  const breakdown = React.useMemo(() => attendanceBreakdown(scoped), [scoped]);

  // Trend chart stays strictly in sync with the top timeframe filter.
  const trendSeries = React.useMemo(() => {
    if (timeframe === '7d') return dailyRateSeries(sessionScoped, 7);
    if (timeframe === '30d') return dailyRateSeries(sessionScoped, 30);
    if (timeframe === 'year') return monthlyRateSeriesForYear(sessionScoped, currentYear);
    return yearlyRateSeries(sessionScoped);
  }, [sessionScoped, timeframe, currentYear]);

  const activeTimeframe = TIMEFRAME_OPTIONS.find((t) => t.id === timeframe) ?? TIMEFRAME_OPTIONS[1];

  function handleExportCsv() {
    const byStudent = new Map<string, typeof scoped>();
    scoped.forEach((a) => {
      if (!a?.student_id) return;
      const list = byStudent.get(a.student_id);
      if (list) list.push(a);
      else byStudent.set(a.student_id, [a]);
    });
    const sessionLabel = sessionId === 'all' ? 'all-sessions' : sessions.find((s) => s.id === sessionId)?.name || 'session';
    const safeSession = sessionLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const headers = ['Admission ID', 'Student Name', 'Grade', 'Belt', 'Status', 'Present', 'Late', 'Absent', 'Total Marks', 'Rate (%)'];
    const rows = [...students]
      .sort((a, b) => displayName(a).localeCompare(displayName(b)))
      .map((s) => {
        const b = attendanceBreakdown(byStudent.get(s.id) || []);
        return [
          s.admission_id || '',
          displayName(s),
          s.grade || '',
          s.belt || '',
          s.left_at ? 'Former' : 'Active',
          b.present,
          b.late,
          b.absent,
          b.total,
          b.rate,
        ];
      });
    downloadCSV(`ack-attendance-${timeframe}-${safeSession}-${today}.csv`, headers, rows);
  }

  const topPlayers = React.useMemo(() => {
    const medalsByStudent = new Map<string, { Gold: number; Silver: number; Bronze: number }>();
    achievements.forEach((a) => {
      if (!a?.student_id) return;
      let m = medalsByStudent.get(a.student_id);
      if (!m) {
        m = { Gold: 0, Silver: 0, Bronze: 0 };
        medalsByStudent.set(a.student_id, m);
      }
      if (a.placement === 'Gold' || a.placement === 'Silver' || a.placement === 'Bronze') {
        m[a.placement]++;
      }
    });
    const attByStudent = new Map<string, typeof scoped>();
    scoped.forEach((a) => {
      if (!a?.student_id) return;
      const list = attByStudent.get(a.student_id);
      if (list) list.push(a);
      else attByStudent.set(a.student_id, [a]);
    });
    const entriesByStudent = new Map<string, number>();
    eventRegistrations.forEach((r) => {
      if (!r?.student_id) return;
      entriesByStudent.set(r.student_id, (entriesByStudent.get(r.student_id) || 0) + 1);
    });
    const rows = students.map((s) => {
      const medals = medalsByStudent.get(s.id) || { Gold: 0, Silver: 0, Bronze: 0 };
      const att = attendanceBreakdown(attByStudent.get(s.id) || []);
      const entries = entriesByStudent.get(s.id) || 0;
      return { student: s, medals, medalsTotal: medals.Gold + medals.Silver + medals.Bronze, att, entries };
    });
    const sorters = {
      attendance: (a, b) => b.att.rate - a.att.rate || b.att.total - a.att.total,
      medals: (a, b) =>
        b.medals.Gold - a.medals.Gold ||
        b.medals.Silver - a.medals.Silver ||
        b.medals.Bronze - a.medals.Bronze ||
        b.medalsTotal - a.medalsTotal,
      participation: (a, b) => b.entries - a.entries || b.medalsTotal - a.medalsTotal,
    };
    return rows
      .filter((r) => (playerMetric === 'attendance' ? r.att.total > 0 : playerMetric === 'medals' ? r.medalsTotal > 0 : r.entries > 0))
      .sort(sorters[playerMetric])
      .slice(0, 6);
  }, [students, scoped, achievements, eventRegistrations, playerMetric]);

  const needsAttention = React.useMemo(() => {
    return students
      .filter((s) => !s.left_at)
      .map((s) => ({ student: s, status: studentAbsenceStatus(sessionScoped, s.id, today) }))
      .filter((r) => r.status && r.status.days > ABSENCE_ALERT_DAYS)
      .sort((a, b) => b.status.days - a.status.days)
      .slice(0, 6);
  }, [students, sessionScoped, today]);

  return (
    <div className="p-4 sm:p-6 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto pb-24 sm:pb-8 space-y-4 overflow-x-hidden">
      {/* Row 1: Single unified filter bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div
          className="inline-flex items-center gap-0.5 p-1 rounded-xl w-full sm:w-auto"
          style={{ background: 'var(--ack-surface-2)' }}
          role="tablist"
          aria-label="Analytics timeframe"
        >
          {TIMEFRAME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={timeframe === opt.id}
              onClick={() => setTimeframe(opt.id)}
              className="flex-1 sm:flex-none px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition active:scale-95"
              style={timeframe === opt.id ? { background: ROYAL, color: '#fff' } : { color: 'var(--ack-muted)' }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
          <select
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
            aria-label="Filter by session"
            className="flex-1 sm:flex-none sm:max-w-[220px] min-w-0 text-xs font-semibold rounded-xl px-3 py-2 border border-[var(--ack-border)] bg-[var(--ack-card)] truncate"
            style={{ color: 'var(--ack-heading)' }}
          >
            <option value="all">All Sessions</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={scoped.length === 0}
            title="Export attendance summary as CSV"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border border-[var(--ack-border)] bg-[var(--ack-card)] transition active:scale-95 disabled:opacity-45"
            style={{ color: ROYAL }}
          >
            <Download size={13} /> Export CSV
          </button>
        </div>
      </div>

      {/* Row 2: Key metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={TrendingUp} label="Attendance Rate" value={`${breakdown.rate}%`} tint={ROYAL} />
        <StatCard icon={Check} label="Present" value={breakdown.present} tint={SUCCESS} />
        <StatCard icon={Clock} label="Late" value={breakdown.late} tint={WARNING} />
        <StatCard icon={XCircle} label="Absent" value={breakdown.absent} tint={DANGER} />
      </div>

      {/* Row 3: Trend + Breakdown side-by-side on desktop */}
      <div className="grid lg:grid-cols-3 gap-4 min-w-0">
        <Card className="p-4 sm:p-5 lg:col-span-2 min-w-0 overflow-hidden">
          <div className="flex items-baseline justify-between gap-2 mb-4 min-w-0">
            <h2 className="text-sm font-bold shrink-0" style={{ color: 'var(--ack-heading)' }}>
              Attendance Trend
            </h2>
            <span className="text-[11px] font-medium text-[var(--ack-muted)] truncate">{activeTimeframe.caption}</span>
          </div>
          <TrendBarChart
            data={trendSeries}
            color={timeframe === 'all' ? GOLD : ROYAL}
            barMinWidth={timeframe === '30d' ? 30 : timeframe === 'all' ? 56 : 42}
          />
        </Card>

        <Card className="p-4 sm:p-5 flex flex-col min-w-0 overflow-hidden">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-sm font-bold" style={{ color: 'var(--ack-heading)' }}>
              Breakdown
            </h2>
            <span className="text-[11px] font-medium text-[var(--ack-muted)] tabular-nums">{breakdown.total} total</span>
          </div>
          {breakdown.total === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8">
              <p className="text-xs text-[var(--ack-muted)]">No records in this timeframe.</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-4">
              <DonutChart
                segments={[
                  { key: 'present', value: breakdown.present, color: SUCCESS },
                  { key: 'late', value: breakdown.late, color: WARNING },
                  { key: 'absent', value: breakdown.absent, color: DANGER },
                ]}
                centerLabel={`${breakdown.rate}%`}
                centerSub="rate"
              />
              <div className="w-full space-y-2">
                {[
                  { label: 'Present', value: breakdown.present, color: SUCCESS },
                  { label: 'Late', value: breakdown.late, color: WARNING },
                  { label: 'Absent', value: breakdown.absent, color: DANGER },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-semibold" style={{ color: 'var(--ack-heading)' }}>
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: row.color }} />
                      {row.label}
                    </span>
                    <span className="text-[var(--ack-muted)] tabular-nums">
                      {row.value} ({Math.round((row.value / breakdown.total) * 100)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Row 4: Actionable lists */}
      <div className="grid sm:grid-cols-2 gap-4 min-w-0">
        <Card className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold flex items-center gap-1.5" style={{ color: 'var(--ack-heading)' }}>
              <AlertTriangle size={14} color={DANGER} /> Needs Attention
            </h2>
            <span className="text-[11px] font-medium text-[var(--ack-muted)]">Absent 2+ wks</span>
          </div>
          {needsAttention.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-xs font-medium" style={{ color: SUCCESS }}>
                All active students are on track.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--ack-border)]">
              {needsAttention.map((r) => (
                <button
                  key={r.student.id}
                  type="button"
                  onClick={() => openStudent(r.student.id)}
                  className="w-full flex items-center gap-3 py-2.5 first:pt-0 last:pb-0 text-left rounded-lg active:scale-[0.99] transition"
                >
                  <Avatar name={displayName(r.student)} size={32} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate" style={{ color: 'var(--ack-heading)' }}>
                      {displayName(r.student)}
                    </p>
                    <p className="text-[11px] text-[var(--ack-muted)] truncate">
                      {r.status.lastAttended ? `Last seen ${r.status.lastAttended}` : 'No attendance yet'}
                    </p>
                  </div>
                  <span className="text-xs font-bold shrink-0 tabular-nums" style={{ color: DANGER }}>
                    {Math.floor(r.status.days / 7)}w {r.status.days % 7}d
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4 sm:p-5 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
            <h2 className="text-sm font-bold flex items-center gap-1.5" style={{ color: 'var(--ack-heading)' }}>
              <Trophy size={14} color={GOLD} /> Top Students
            </h2>
            <div className="inline-flex gap-0.5 p-0.5 rounded-lg" style={{ background: 'var(--ack-surface-2)' }}>
              {METRIC_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPlayerMetric(opt.id)}
                  className="px-2 py-1 rounded-md text-[10px] font-bold transition"
                  style={playerMetric === opt.id ? { background: ROYAL, color: '#fff' } : { color: 'var(--ack-muted)' }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          {topPlayers.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-xs text-[var(--ack-muted)]">Not enough data yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--ack-border)]">
              {topPlayers.map((r, i) => (
                <button
                  key={r.student.id}
                  type="button"
                  onClick={() => openStudent(r.student.id)}
                  className="w-full flex items-center gap-3 py-2.5 first:pt-0 last:pb-0 text-left rounded-lg active:scale-[0.99] transition"
                >
                  <span className="w-5 text-xs font-extrabold shrink-0 tabular-nums" style={{ color: i < 3 ? GOLD : 'var(--ack-muted)' }}>
                    {i + 1}
                  </span>
                  <Avatar name={displayName(r.student)} size={32} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate" style={{ color: 'var(--ack-heading)' }}>
                      {displayName(r.student)}
                    </p>
                    <p className="text-[11px] text-[var(--ack-muted)] truncate">
                      {playerMetric === 'attendance' && `${r.att.total} marks`}
                      {playerMetric === 'medals' && `${r.medals.Gold}G · ${r.medals.Silver}S · ${r.medals.Bronze}B`}
                      {playerMetric === 'participation' && `${r.entries} event${r.entries === 1 ? '' : 's'} entered`}
                    </p>
                  </div>
                  <span className="text-xs font-bold shrink-0 tabular-nums" style={{ color: playerMetric === 'medals' ? GOLD : SUCCESS }}>
                    {playerMetric === 'medals' ? r.medalsTotal : playerMetric === 'attendance' ? `${r.att.rate}%` : r.entries}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

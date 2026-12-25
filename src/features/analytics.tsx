import React from 'react';
import { Calendar, Trophy, Check, Clock, AlertTriangle, TrendingUp } from '../icons';
import { DonutChart, TrendBarChart } from '../components/charts';
import { Avatar, BeltBadge, Card, StatCard } from '../components/ui';
import { ROYAL, GOLD, SUCCESS, DANGER, WARNING } from '../lib/theme';
import { todayISO, ymd } from '../lib/dates';
import { displayName } from '../lib/identity';
import {
  attendanceYears,
  attendanceBreakdown,
  dailyRateSeries,
  monthlyRateSeriesForYear,
  monthlyRateSeriesRolling,
  yearlyRateSeries,
  ABSENCE_ALERT_DAYS,
  studentAbsenceStatus,
} from '../lib/attendance';

export const DAILY_RANGE_OPTIONS = [
  { id: 7, label: '7D' },
  { id: 14, label: '14D' },
  { id: 30, label: '30D' },
];

type Timeframe = '7d' | '30d' | 'year' | 'all';
type TrendMode = 'daily' | 'monthly' | 'yearly';

function timeframeStart(tf: Timeframe, todayIso: string): string | null {
  if (tf === 'all') return null;
  if (tf === 'year') return `${todayIso.slice(0, 4)}-01-01`;
  const [y, m, d] = todayIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - (tf === '7d' ? 6 : 29));
  return ymd(dt);
}

export function AnalyticsView({ students, attendance, sessions, achievements, eventRegistrations, openStudent }) {
  const years: string[] = React.useMemo(() => attendanceYears(attendance), [attendance]);
  const [sessionId, setSessionId] = React.useState('all');
  const [timeframe, setTimeframe] = React.useState<Timeframe>('30d');
  const [trendMode, setTrendMode] = React.useState<TrendMode>('daily');
  const [dailyRange, setDailyRange] = React.useState(14);
  const [monthYear, setMonthYear] = React.useState('rolling');
  const [playerMetric, setPlayerMetric] = React.useState<'attendance' | 'medals' | 'participation'>('attendance');

  const today = todayISO();

  // Session-only slice — drives Needs Attention and Yearly trend.
  const sessionScoped = React.useMemo(
    () => attendance.filter((a) => sessionId === 'all' || (a?.session_id || null) === sessionId),
    [attendance, sessionId]
  );

  // Unified timeframe + session slice — drives KPI tiles, Breakdown Donut,
  // and Top Players attendance ranking consistently.
  const scoped = React.useMemo(() => {
    const start = timeframeStart(timeframe, today);
    return sessionScoped.filter((a) => !start || (typeof a?.date === 'string' && a.date >= start && a.date <= today));
  }, [sessionScoped, timeframe, today]);

  const breakdown = React.useMemo(() => attendanceBreakdown(scoped), [scoped]);

  const trendSeries = React.useMemo(() => {
    if (trendMode === 'daily') return dailyRateSeries(sessionScoped, dailyRange);
    if (trendMode === 'yearly') return yearlyRateSeries(sessionScoped);
    return monthYear === 'rolling' ? monthlyRateSeriesRolling(sessionScoped) : monthlyRateSeriesForYear(sessionScoped, monthYear);
  }, [sessionScoped, trendMode, dailyRange, monthYear]);

  // Top Players — defaults to Attendance (Hall of Fame already covers Medals).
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
      .slice(0, 8);
  }, [students, scoped, achievements, eventRegistrations, playerMetric]);

  const needsAttention = React.useMemo(() => {
    return students
      .filter((s) => !s.left_at)
      .map((s) => ({ student: s, status: studentAbsenceStatus(sessionScoped, s.id, today) }))
      .filter((r) => r.status && r.status.days > ABSENCE_ALERT_DAYS)
      .sort((a, b) => b.status.days - a.status.days)
      .slice(0, 6);
  }, [students, sessionScoped, today]);

  const timeframeLabel =
    timeframe === '7d' ? 'Last 7 days' : timeframe === '30d' ? 'Last 30 days' : timeframe === 'year' ? 'This year' : 'All time';

  return (
    <div className="p-4 sm:p-6 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto pb-24 sm:pb-8">
      {/* Unified filter bar */}
      <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              ['7d', '7D'],
              ['30d', '30D'],
              ['year', 'This Year'],
              ['all', 'All Time'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTimeframe(id)}
              className="px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition active:scale-95"
              style={
                timeframe === id ? { background: ROYAL, color: '#fff' } : { background: 'var(--ack-surface-2)', color: 'var(--ack-muted)' }
              }
            >
              {label}
            </button>
          ))}
        </div>
        <select
          value={sessionId}
          onChange={(e) => setSessionId(e.target.value)}
          aria-label="Filter by session"
          className="text-xs font-semibold rounded-full px-3 py-1.5 border border-[var(--ack-border)] bg-[var(--ack-card)] shrink-0"
          style={{ color: 'var(--ack-heading)' }}
        >
          <option value="all">All Sessions</option>
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Unified KPI tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <StatCard icon={Calendar} label="Records" value={breakdown.total} tint={ROYAL} />
        <StatCard icon={TrendingUp} label="Attendance Rate" value={`${breakdown.rate}%`} tint={SUCCESS} />
        <StatCard icon={Check} label="Present" value={breakdown.present} tint={SUCCESS} />
        <StatCard icon={Clock} label="Late" value={breakdown.late} tint={WARNING} />
      </div>

      {/* Single combined Attendance Trend card */}
      <Card className="p-4 mb-4">
        <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
          <h2 className="text-sm font-bold" style={{ color: 'var(--ack-heading)' }}>
            Attendance Trend
          </h2>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex gap-1 p-0.5 rounded-lg" style={{ background: 'var(--ack-surface-2)' }}>
              {(['daily', 'monthly', 'yearly'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTrendMode(m)}
                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize transition"
                  style={trendMode === m ? { background: ROYAL, color: '#fff' } : { color: 'var(--ack-muted)' }}
                >
                  {m}
                </button>
              ))}
            </div>
            {trendMode === 'daily' && (
              <div className="flex gap-1">
                {DAILY_RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDailyRange(opt.id)}
                    className="px-2 py-1 rounded-full text-[10px] font-bold"
                    style={
                      dailyRange === opt.id
                        ? { background: `${ROYAL}1A`, color: ROYAL }
                        : { background: 'var(--ack-surface-2)', color: 'var(--ack-muted)' }
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
            {trendMode === 'monthly' && years.length > 0 && (
              <select
                value={monthYear}
                onChange={(e) => setMonthYear(e.target.value)}
                aria-label="Select year for monthly trend"
                className="text-[11px] font-semibold rounded-full px-2.5 py-1 border border-[var(--ack-border)] bg-[var(--ack-card)]"
                style={{ color: 'var(--ack-heading)' }}
              >
                <option value="rolling">Last 12 mo</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
        <TrendBarChart
          data={trendSeries}
          color={trendMode === 'yearly' ? GOLD : ROYAL}
          barMinWidth={trendMode === 'daily' ? (dailyRange === 30 ? 34 : 46) : trendMode === 'yearly' ? 64 : 52}
        />
      </Card>

      {/* Compact Breakdown Donut aligned with top filter */}
      <Card className="p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold" style={{ color: 'var(--ack-heading)' }}>
            Breakdown
          </h2>
          <span className="text-[11px] font-semibold text-[var(--ack-muted)]">{timeframeLabel}</span>
        </div>
        {breakdown.total === 0 ? (
          <p className="text-xs text-[var(--ack-muted)] text-center py-6">No attendance records in this timeframe.</p>
        ) : (
          <div className="flex items-center gap-6 flex-wrap justify-center">
            <DonutChart
              segments={[
                { key: 'present', value: breakdown.present, color: SUCCESS },
                { key: 'late', value: breakdown.late, color: WARNING },
                { key: 'absent', value: breakdown.absent, color: DANGER },
              ]}
              centerLabel={`${breakdown.rate}%`}
              centerSub={`${breakdown.total} marks`}
            />
            <div className="space-y-2.5">
              {[
                { label: 'Present', value: breakdown.present, color: SUCCESS },
                { label: 'Late', value: breakdown.late, color: WARNING },
                { label: 'Absent', value: breakdown.absent, color: DANGER },
              ].map((row) => (
                <div key={row.label} className="flex items-center gap-2 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: row.color }} />
                  <span className="font-semibold w-14" style={{ color: 'var(--ack-heading)' }}>
                    {row.label}
                  </span>
                  <span className="text-[var(--ack-muted)] tabular-nums">
                    {row.value} · {breakdown.total ? Math.round((row.value / breakdown.total) * 100) : 0}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Actionable Insights Grid */}
      <div className="grid sm:grid-cols-2 gap-4">
        <Card className="p-4">
          <h2 className="text-sm font-bold mb-1 flex items-center gap-1.5" style={{ color: 'var(--ack-heading)' }}>
            <AlertTriangle size={14} color={DANGER} /> Needs Attention
          </h2>
          <p className="text-[10px] text-[var(--ack-muted)] mb-3">Active students not seen in 2+ weeks</p>
          {needsAttention.length === 0 ? (
            <p className="text-xs text-[var(--ack-muted)]">Nobody&apos;s on a long absence streak right now.</p>
          ) : (
            <div className="space-y-2.5">
              {needsAttention.map((r) => (
                <button
                  key={r.student.id}
                  type="button"
                  onClick={() => openStudent(r.student.id)}
                  className="w-full flex items-center gap-2.5 text-left active:scale-[0.99] transition"
                >
                  <Avatar name={displayName(r.student)} size={30} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate" style={{ color: 'var(--ack-heading)' }}>
                      {displayName(r.student)}
                    </p>
                    <p className="text-[10px] text-[var(--ack-muted)] truncate">
                      {r.status.lastAttended ? `Last seen ${r.status.lastAttended}` : 'Never attended'}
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

        <Card className="p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-sm font-bold flex items-center gap-1.5" style={{ color: 'var(--ack-heading)' }}>
              <Trophy size={14} color={GOLD} /> Top Students
            </h2>
          </div>
          <div className="flex gap-1 mb-3">
            {(
              [
                ['attendance', 'Attendance'],
                ['medals', 'Medals'],
                ['participation', 'Events'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPlayerMetric(id)}
                className="px-2.5 py-1 rounded-full text-[10px] font-bold transition"
                style={
                  playerMetric === id
                    ? { background: ROYAL, color: '#fff' }
                    : { background: 'var(--ack-surface-2)', color: 'var(--ack-muted)' }
                }
              >
                {label}
              </button>
            ))}
          </div>
          {topPlayers.length === 0 ? (
            <p className="text-xs text-[var(--ack-muted)]">Not enough data yet.</p>
          ) : (
            <div className="space-y-2.5">
              {topPlayers.map((r, i) => (
                <button
                  key={r.student.id}
                  type="button"
                  onClick={() => openStudent(r.student.id)}
                  className="w-full flex items-center gap-2.5 text-left active:scale-[0.99] transition"
                >
                  <span className="w-5 text-xs font-extrabold shrink-0 tabular-nums" style={{ color: i < 3 ? GOLD : 'var(--ack-muted)' }}>
                    #{i + 1}
                  </span>
                  <Avatar name={displayName(r.student)} size={30} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate" style={{ color: 'var(--ack-heading)' }}>
                      {displayName(r.student)}
                    </p>
                    <p className="text-[10px] text-[var(--ack-muted)] truncate">
                      {playerMetric === 'attendance' && `${r.att.rate}% · ${r.att.total} marks`}
                      {playerMetric === 'medals' && `${r.medals.Gold}G · ${r.medals.Silver}S · ${r.medals.Bronze}B`}
                      {playerMetric === 'participation' && `${r.entries} event${r.entries === 1 ? '' : 's'} entered`}
                    </p>
                  </div>
                  <BeltBadge belt={r.student.belt} small />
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

import React from 'react';
import {
  Users,
  Calendar,
  Trophy,
  Plus,
  X,
  Edit3,
  Edit2,
  Trash2,
  Award,
  Medal,
  TrendingUp,
  PieChartIcon,
  Search,
  Download,
  Copy,
  FileText,
} from '../icons';
import { DonutChart, TrendBarChart } from '../components/charts';
import { Avatar, BeltBadge, LevelBadge, Card, StatCard, PrimaryButton, Field, inputCls, Modal, ConfirmDialog } from '../components/ui';
import { useToast } from '../components/Toast';
import { NAVY, ROYAL, GOLD, SUCCESS, DANGER, LEVELS, PLACEMENT_STYLE, PLACEMENTS, EVENT_PRESETS } from '../lib/theme';
import {
  rosterForEvent,
  tournamentAnalytics,
  seriesYearlyStats,
  buildMedalIndex,
  buildLeaderboard,
  tournamentStatus,
} from '../lib/tournament';
import { downloadCSV } from '../lib/csv';
import { todayISO } from '../lib/dates';
import { displayName } from '../lib/identity';

function errMsg(e: unknown, fallback: string): string {
  if (e instanceof Error && e.message) return e.message;
  if (e && typeof e === 'object' && 'message' in e && typeof (e as { message?: unknown }).message === 'string') {
    const msg = (e as { message: string }).message;
    if (msg) return msg;
  }
  return fallback;
}

const STATUS_META = {
  upcoming: { label: 'Upcoming', bg: `${ROYAL}18`, fg: ROYAL },
  today: { label: 'Today', bg: `${SUCCESS}1F`, fg: '#15803D' },
  past: { label: 'Completed', bg: 'var(--ack-surface-2)', fg: 'var(--ack-muted)' },
  unscheduled: { label: 'Date TBD', bg: 'var(--ack-surface-2)', fg: 'var(--ack-muted)' },
};

function MedalPills({ gold = 0, silver = 0, bronze = 0, compact = false }) {
  const items = [
    { key: 'G', count: gold, bg: '#D4AF3720', fg: '#9A6F04', dot: '#D4AF37' },
    { key: 'S', count: silver, bg: '#9CA3AF22', fg: '#4B5563', dot: '#9CA3AF' },
    { key: 'B', count: bronze, bg: '#CD7F3220', fg: '#9A4E1C', dot: '#CD7F32' },
  ];
  return (
    <div className="flex items-center gap-1 shrink-0" aria-label={`${gold} gold, ${silver} silver, ${bronze} bronze`}>
      {items.map((m) => (
        <span
          key={m.key}
          className={`inline-flex items-center gap-1 rounded-full font-bold tabular-nums ${
            compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
          }`}
          style={{
            background: m.count > 0 ? m.bg : 'var(--ack-surface-2)',
            color: m.count > 0 ? m.fg : 'var(--ack-muted)',
            opacity: m.count > 0 ? 1 : 0.65,
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: m.count > 0 ? m.dot : '#9CA3AF' }} />
          {m.count}
          {m.key}
        </span>
      ))}
    </div>
  );
}

function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.unscheduled;
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide shrink-0"
      style={{ background: meta.bg, color: meta.fg }}
    >
      {meta.label}
    </span>
  );
}

function ClubMedalBanner({ totals, tournamentCount, upcomingCount, onNewTournament, onLogAchievement }) {
  const totalMedals = totals.Gold + totals.Silver + totals.Bronze;
  const gPct = totalMedals ? (totals.Gold / totalMedals) * 100 : 0;
  const sPct = totalMedals ? (totals.Silver / totalMedals) * 100 : 0;
  const bPct = totalMedals ? (totals.Bronze / totalMedals) * 100 : 0;

  return (
    <div
      className="rounded-2xl p-5 mb-4 text-white shadow-sm overflow-hidden relative"
      style={{ background: `linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%)` }}
    >
      <div
        className="absolute top-0 right-0 w-40 h-40 rounded-full opacity-10 pointer-events-none"
        style={{ background: GOLD, transform: 'translate(30%, -35%)' }}
      />
      <div className="relative">
        <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: GOLD }}>
              Ananda College Karate
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-0.5" style={{ fontFamily: 'Poppins, sans-serif' }}>
              Achievements & Tournaments
            </h1>
            <p className="text-xs text-white/75 mt-0.5">
              {tournamentCount} tournament{tournamentCount === 1 ? '' : 's'} · {upcomingCount} upcoming · {totals.total} result
              {totals.total === 1 ? '' : 's'} logged
            </p>
          </div>
          {(onNewTournament || onLogAchievement) && (
            <div className="flex items-center gap-2 flex-wrap">
              {onLogAchievement && (
                <button
                  onClick={onLogAchievement}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition active:scale-95 bg-white/15 hover:bg-white/25 text-white border border-white/20"
                >
                  <Trophy size={14} /> Log Achievement
                </button>
              )}
              {onNewTournament && (
                <button
                  onClick={onNewTournament}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shadow-sm"
                  style={{ background: GOLD, color: NAVY }}
                >
                  <Plus size={14} /> New Tournament
                </button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'Gold', value: totals.Gold, color: '#FDE047' },
            { label: 'Silver', value: totals.Silver, color: '#E5E7EB' },
            { label: 'Bronze', value: totals.Bronze, color: '#FDBA74' },
            { label: 'Total Medals', value: totalMedals, color: GOLD },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl px-3 py-2.5 bg-white/10 border border-white/10">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-white/70">{stat.label}</p>
              <p className="text-xl font-extrabold tabular-nums mt-0.5" style={{ color: stat.color, fontFamily: 'Poppins, sans-serif' }}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {totalMedals > 0 && (
          <div className="mt-3.5">
            <div className="h-1.5 w-full rounded-full overflow-hidden flex bg-white/15">
              {gPct > 0 && <div style={{ width: `${gPct}%`, background: '#FACC15' }} />}
              {sPct > 0 && <div style={{ width: `${sPct}%`, background: '#D1D5DB' }} />}
              {bPct > 0 && <div style={{ width: `${bPct}%`, background: '#FB923C' }} />}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function AddAchievementModal({ students, tournaments, onClose, onSave, lockStudentId = undefined, existing = undefined }) {
  const orderedStudents = React.useMemo(() => {
    const list = Array.isArray(students) ? students : [];
    const active = list.filter((s) => !s.left_at);
    const former = list.filter((s) => !!s.left_at);
    return [...active, ...former];
  }, [students]);

  const [studentId, setStudentId] = React.useState(lockStudentId || existing?.student_id || orderedStudents[0]?.id || '');
  const lockedStudent = lockStudentId ? orderedStudents.find((s) => s.id === lockStudentId) : null;
  const [title, setTitle] = React.useState(existing?.title || '');
  const [level, setLevel] = React.useState(existing?.level || 'School');
  const [placement, setPlacement] = React.useState(existing?.placement || '');
  const [tournamentId, setTournamentId] = React.useState(existing?.tournament_id || '');
  const [date, setDate] = React.useState(existing?.date || todayISO());
  const [notes, setNotes] = React.useState(existing?.notes || '');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  function handleTournamentChange(tid: string) {
    setTournamentId(tid);
    const t = (tournaments || []).find((x) => x.id === tid);
    if (t && !existing) {
      if (t.level) setLevel(t.level);
      if (t.date) setDate(t.date);
      if (!title.trim()) setTitle(t.name);
    }
  }

  async function submit() {
    setError('');
    if (!studentId) {
      setError('Please select a student.');
      return;
    }
    if (!title.trim()) {
      setError('Please enter a competition or achievement title.');
      return;
    }
    setSaving(true);
    try {
      const data: Record<string, unknown> = {
        student_id: studentId,
        title: title.trim(),
        level,
        date: date || todayISO(),
        notes: notes.trim() || null,
        tournament_id: tournamentId || null,
        placement: placement || null,
      };
      if (existing) data.id = existing.id;
      await onSave(data);
    } catch (e) {
      setError(errMsg(e, 'Could not save achievement.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={existing ? 'Edit Achievement' : 'Log Achievement'} onClose={onClose} wide>
      <Field label="Student">
        {lockedStudent ? (
          <div className={`${inputCls} flex items-center text-[var(--ack-muted)]`}>
            {displayName(lockedStudent)} ({lockedStudent.admission_id})
          </div>
        ) : (
          <select className={inputCls} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            {orderedStudents.map((s) => (
              <option key={s.id} value={s.id}>
                {displayName(s)} ({s.admission_id || 'No ID'}){s.left_at ? ' — Former' : ''}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Competition / Achievement title">
        <input
          className={inputCls}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. National Karate Championship 2026 — Kata"
        />
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Level">
          <select className={inputCls} value={level} onChange={(e) => setLevel(e.target.value)}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date">
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      <Field label="Placement (optional)">
        <div className="flex flex-wrap gap-1.5 mb-2">
          {['Gold', 'Silver', 'Bronze', 'Best 8', 'Participant'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPlacement(placement === p ? '' : p)}
              className="px-2.5 py-1 rounded-full text-[11px] font-bold border transition"
              style={
                placement === p
                  ? { background: ROYAL, color: '#fff', borderColor: ROYAL }
                  : { borderColor: 'var(--ack-border)', color: 'var(--ack-muted)', background: 'var(--ack-surface-2)' }
              }
            >
              {p}
            </button>
          ))}
        </div>
        <select className={inputCls} value={placement} onChange={(e) => setPlacement(e.target.value)}>
          <option value="">— None —</option>
          {PLACEMENTS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Notes (optional)">
        <textarea rows={2} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      <details className="mb-3">
        <summary className="text-xs font-semibold cursor-pointer" style={{ color: ROYAL }}>
          Link to a tournament (optional)
        </summary>
        <div className="mt-2">
          <select className={inputCls} value={tournamentId} onChange={(e) => handleTournamentChange(e.target.value)}>
            <option value="">— None —</option>
            {(tournaments || []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </details>
      {error && <p className="text-xs text-red-600 mb-3 font-medium">{error}</p>}
      <PrimaryButton onClick={submit} disabled={saving} className="w-full" style={{ background: GOLD }}>
        {saving ? 'Saving…' : existing ? 'Save Changes' : 'Save Achievement'}
      </PrimaryButton>
    </Modal>
  );
}

export function TournamentFormModal({ series, existing = undefined, onClose, onSave, onCreateSeries }) {
  const [useNewSeries, setUseNewSeries] = React.useState(!existing && series.length === 0);
  const [seriesId, setSeriesId] = React.useState(existing?.series_id || '');
  const [newSeriesName, setNewSeriesName] = React.useState('');
  const [level, setLevel] = React.useState(existing?.level || 'School');
  const [name, setName] = React.useState(existing?.name || '');
  const [date, setDate] = React.useState(existing?.date || todayISO());
  const [location, setLocation] = React.useState(existing?.location || '');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  function applySeriesDefaults(sId, dateVal) {
    const s = series.find((x) => x.id === sId);
    if (s && !existing) {
      setLevel(s.level);
      const year = (dateVal || date || todayISO()).slice(0, 4);
      setName(`${s.name} ${year}`);
    }
  }

  async function submit() {
    setError('');
    let finalSeriesId = seriesId || null;
    setSaving(true);
    try {
      if (useNewSeries && !onCreateSeries) {
        setError('Creating a new series is not available here.');
        setSaving(false);
        return;
      }
      if (useNewSeries) {
        if (!newSeriesName.trim()) {
          setError('Give the series a name (e.g. "Senior School Championship").');
          setSaving(false);
          return;
        }
        const created = await onCreateSeries({ name: newSeriesName.trim(), level });
        finalSeriesId = created?.id || null;
      }
      if (!name.trim()) {
        setError('Give this tournament a name.');
        setSaving(false);
        return;
      }
      const saved = await onSave({
        ...(existing ? { id: existing.id } : {}),
        name: name.trim(),
        level,
        date: date || null,
        location: location || null,
        series_id: finalSeriesId,
      });
      onClose();
      return saved;
    } catch (e) {
      setError(errMsg(e, 'Something went wrong.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={existing ? 'Edit Tournament' : 'New Tournament'} onClose={onClose} wide>
      <p className="text-xs text-[var(--ack-muted)] mb-3">
        Link this to a series (e.g. "Senior School Championship") so results across years — '26, '27, '28 — can be compared automatically.
      </p>
      <Field label="Series">
        {!useNewSeries ? (
          <select
            className={inputCls}
            value={seriesId}
            onChange={(e) => {
              setSeriesId(e.target.value);
              applySeriesDefaults(e.target.value, date);
            }}
          >
            <option value="">— One-off tournament (no series) —</option>
            {series.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        ) : (
          <input
            className={inputCls}
            value={newSeriesName}
            onChange={(e) => setNewSeriesName(e.target.value)}
            placeholder="e.g. Senior School Championship"
          />
        )}
        {onCreateSeries && (
          <button
            type="button"
            onClick={() => {
              setUseNewSeries((v) => !v);
              setSeriesId('');
            }}
            className="text-xs font-semibold mt-1.5"
            style={{ color: ROYAL }}
          >
            {useNewSeries ? '← Choose an existing series instead' : '+ Start a new series'}
          </button>
        )}
      </Field>
      <Field label="Tournament name">
        <input
          className={inputCls}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Senior School Championship 2026"
        />
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Level">
          <select className={inputCls} value={level} onChange={(e) => setLevel(e.target.value)}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date">
          <input
            type="date"
            className={inputCls}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              applySeriesDefaults(seriesId, e.target.value);
            }}
          />
        </Field>
      </div>
      <Field label="Location (optional)">
        <input
          className={inputCls}
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g. Sugathadasa Indoor Stadium"
        />
      </Field>
      {error && <p className="text-xs text-red-600 mb-3 font-medium">{error}</p>}
      <PrimaryButton onClick={submit} disabled={saving} className="w-full" style={{ background: ROYAL }}>
        {saving ? 'Saving…' : existing ? 'Save Changes' : 'Create Tournament'}
      </PrimaryButton>
    </Modal>
  );
}

export function TournamentEventFormModal({ onClose, onSave }) {
  const [category, setCategory] = React.useState<'individual' | 'team'>('individual');
  const [eventName, setEventName] = React.useState(EVENT_PRESETS.individual[0]);
  const [teamSize, setTeamSize] = React.useState<number | string>(3);
  const [dates, setDates] = React.useState([todayISO()]);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    setEventName(EVENT_PRESETS[category][0]);
  }, [category]);

  function setDateAt(i, v) {
    setDates((ds) => ds.map((d, idx) => (idx === i ? v : d)));
  }
  function addDate() {
    setDates((ds) => [...ds, '']);
  }
  function removeDate(i) {
    setDates((ds) => ds.filter((_, idx) => idx !== i));
  }

  async function submit() {
    setError('');
    const trimmed = eventName.trim();
    if (!trimmed) {
      setError('Enter an event or division name.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        name: trimmed,
        category,
        team_size: category === 'team' ? Math.max(2, Number(teamSize) || 3) : null,
        dates: dates.filter(Boolean),
      });
      onClose();
    } catch (e) {
      setError(errMsg(e, 'Could not add event.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Add Event / Division" onClose={onClose}>
      <Field label="Type">
        <div className="flex gap-2">
          {(['individual', 'team'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className="flex-1 py-2 rounded-xl text-xs font-semibold capitalize border"
              style={
                category === c
                  ? { background: ROYAL, color: '#fff', borderColor: ROYAL }
                  : { borderColor: 'var(--ack-border)', color: 'var(--ack-muted)' }
              }
            >
              {c}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Quick preset">
        <div className="flex flex-wrap gap-1.5 mb-2">
          {EVENT_PRESETS[category].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setEventName(p)}
              className="px-2.5 py-1 rounded-full text-[11px] font-bold border transition"
              style={
                eventName === p
                  ? { background: `${ROYAL}1A`, color: ROYAL, borderColor: ROYAL }
                  : { borderColor: 'var(--ack-border)', color: 'var(--ack-muted)' }
              }
            >
              {p}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Event / Division name">
        <input
          className={inputCls}
          value={eventName}
          onChange={(e) => setEventName(e.target.value)}
          placeholder="e.g. U-14 Boys Kumite -45kg"
        />
      </Field>
      {category === 'team' && (
        <Field label="Team size">
          <input type="number" min="2" className={inputCls} value={teamSize} onChange={(e) => setTeamSize(e.target.value)} />
        </Field>
      )}
      <Field label="Event date(s)">
        <div className="space-y-2">
          {dates.map((d, i) => (
            <div key={i} className="flex gap-2">
              <input type="date" className={`${inputCls} flex-1`} value={d} onChange={(e) => setDateAt(i, e.target.value)} />
              {dates.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeDate(i)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: `${DANGER}14` }}
                >
                  <X size={14} color={DANGER} />
                </button>
              )}
            </div>
          ))}
          <button type="button" onClick={addDate} className="text-xs font-semibold" style={{ color: ROYAL }}>
            + Add another day
          </button>
        </div>
      </Field>
      {error && <p className="text-xs text-red-600 mb-3 font-medium">{error}</p>}
      <PrimaryButton onClick={submit} disabled={saving} className="w-full" style={{ background: ROYAL }}>
        {saving ? 'Adding…' : 'Add Event'}
      </PrimaryButton>
    </Modal>
  );
}

export function ResultEntryModal({ student, event, tournament, existing, onClose, onSave, onDelete }) {
  const [placement, setPlacement] = React.useState(existing?.placement || '');
  const [date, setDate] = React.useState(existing?.date || tournament.date || todayISO());
  const [notes, setNotes] = React.useState(existing?.notes || '');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  async function submit() {
    setError('');
    setSaving(true);
    try {
      const title = `${event.name}${placement ? ' — ' + placement : ''}`;
      await onSave({
        ...(existing ? { id: existing.id } : {}),
        student_id: student.id,
        tournament_id: tournament.id,
        event_id: event.id,
        title,
        level: tournament.level,
        date: date || todayISO(),
        notes: notes || null,
        placement: placement || null,
      });
      onClose();
    } catch (e) {
      setError(errMsg(e, 'Could not save result.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`Result — ${displayName(student)}`} onClose={onClose}>
      <p className="text-xs text-[var(--ack-muted)] mb-3">
        {event.name}
        {event.category === 'team' ? ` (Team of ${event.team_size})` : ''}
      </p>
      <Field label="Placement">
        <select className={inputCls} value={placement} onChange={(e) => setPlacement(e.target.value)}>
          <option value="">— No result yet —</option>
          {PLACEMENTS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Date">
        <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field label="Notes (optional)">
        <textarea rows={2} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      {error && <p className="text-xs text-red-600 mb-3 font-medium">{error}</p>}
      <PrimaryButton onClick={submit} disabled={saving} className="w-full" style={{ background: GOLD }}>
        {saving ? 'Saving…' : 'Save Result'}
      </PrimaryButton>
      {existing && onDelete && (
        <button onClick={() => setConfirmDelete(true)} className="w-full mt-2 text-xs font-semibold text-red-600 py-2">
          Remove result
        </button>
      )}
      {confirmDelete && (
        <ConfirmDialog
          title="Remove this result?"
          message="This deletes the achievement record for this student's result in this event."
          onCancel={() => setConfirmDelete(false)}
          onConfirm={async () => {
            await onDelete(existing.id);
            setConfirmDelete(false);
            onClose();
          }}
        />
      )}
    </Modal>
  );
}

export function TournamentSummaryModal({ tournament, thisSeries, stats, events, registrations, students, achievements, onClose }) {
  const { showToast, ToastComponent } = useToast();
  const studentMap = React.useMemo(() => new Map((students || []).map((s) => [s.id, s])), [students]);
  const eventGroups = React.useMemo(() => {
    const evList = (events || []).filter((e) => e.tournament_id === tournament.id);
    return evList.map((ev) => {
      const results = (achievements || [])
        .filter((a) => a.event_id === ev.id)
        .sort((a, b) => {
          const order = { Gold: 0, Silver: 1, Bronze: 2, 'Best 8': 3, Participant: 4 };
          return (order[a.placement] ?? 9) - (order[b.placement] ?? 9);
        })
        .map((a) => ({ achievement: a, student: studentMap.get(a.student_id) }));
      const registeredCount = (registrations || []).filter((r) => r.event_id === ev.id).length;
      return { event: ev, results, registeredCount };
    });
  }, [events, achievements, registrations, tournament.id, studentMap]);

  function buildShareText() {
    const lines = [
      `ANANDA COLLEGE KARATE`,
      `${tournament.name}`,
      [tournament.level, tournament.date, tournament.location].filter(Boolean).join(' · '),
      ``,
      `MEDAL TALLY: ${stats.medals.Gold} Gold · ${stats.medals.Silver} Silver · ${stats.medals.Bronze} Bronze (${stats.participants} competitors)`,
    ];
    eventGroups.forEach(({ event, results }) => {
      if (!results.length) return;
      lines.push(``, `${event.name}:`);
      results.forEach(({ achievement, student }) => {
        const name = student ? displayName(student) : 'Student';
        const tag = achievement.placement ? `[${achievement.placement}]` : '[Result]';
        lines.push(`- ${tag} ${name}`);
      });
    });
    return lines.join('\n');
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(buildShareText());
      showToast('Summary copied — ready to share!');
    } catch {
      showToast('Could not copy automatically. Use Print / Save PDF.', 'error');
    }
  }

  return (
    <Modal title="Tournament Results Summary" onClose={onClose} wide>
      {ToastComponent}
      <div className="print-area rounded-2xl overflow-hidden border border-[var(--ack-border)] mb-4">
        <div className="p-5 text-white" style={{ background: `linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%)` }}>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: GOLD }}>
            Ananda College Karate
          </p>
          <h2 className="text-xl font-extrabold mt-0.5" style={{ fontFamily: 'Poppins, sans-serif' }}>
            {tournament.name}
          </h2>
          <p className="text-xs text-white/80 mt-1">
            {[thisSeries?.name, tournament.level, tournament.date, tournament.location].filter(Boolean).join(' · ')}
          </p>
          <div className="grid grid-cols-4 gap-2 mt-4">
            {[
              ['Gold', stats.medals.Gold, '#FDE047'],
              ['Silver', stats.medals.Silver, '#E5E7EB'],
              ['Bronze', stats.medals.Bronze, '#FDBA74'],
              ['Competitors', stats.participants, GOLD],
            ].map(([label, val, color]) => (
              <div key={String(label)} className="rounded-lg bg-white/10 px-2.5 py-2 text-center">
                <p className="text-lg font-extrabold tabular-nums" style={{ color: String(color), fontFamily: 'Poppins, sans-serif' }}>
                  {val}
                </p>
                <p className="text-[9px] uppercase tracking-wide text-white/75">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 space-y-4 bg-[var(--ack-card)]">
          {eventGroups.map(({ event, results, registeredCount }) => (
            <div key={event.id}>
              <div className="flex items-center justify-between border-b border-[var(--ack-border)] pb-1 mb-2">
                <p className="text-xs font-bold uppercase tracking-wide" style={{ color: ROYAL }}>
                  {event.name}
                </p>
                <p className="text-[10px] text-[var(--ack-muted)]">
                  {results.length}/{registeredCount} scored
                </p>
              </div>
              {results.length === 0 ? (
                <p className="text-[11px] text-[var(--ack-muted)]">No results entered yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {results.map(({ achievement, student }) => (
                    <div key={achievement.id} className="flex items-center justify-between text-xs gap-2">
                      <span className="font-medium truncate" style={{ color: 'var(--ack-heading)' }}>
                        {student ? displayName(student) : 'Student'}
                      </span>
                      {achievement.placement && (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                          style={{
                            background: PLACEMENT_STYLE[achievement.placement]?.bg || 'var(--ack-surface-2)',
                            color: PLACEMENT_STYLE[achievement.placement]?.fg || 'var(--ack-muted)',
                          }}
                        >
                          {achievement.placement}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {eventGroups.length === 0 && (
            <p className="text-xs text-[var(--ack-muted)] text-center py-4">No events or results recorded yet.</p>
          )}
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        <button
          onClick={copySummary}
          className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold border border-[var(--ack-border)] flex items-center justify-center gap-1.5"
          style={{ color: 'var(--ack-heading)' }}
        >
          <Copy size={14} /> Copy Summary Text
        </button>
        <PrimaryButton
          onClick={() => window.print()}
          className="flex-1 flex items-center justify-center gap-1.5"
          style={{ background: ROYAL }}
        >
          <FileText size={14} /> Print / Save PDF
        </PrimaryButton>
      </div>
    </Modal>
  );
}

const QUICK_MEDALS = [
  { key: 'G', placement: 'Gold', activeBg: '#D4AF37', activeFg: '#1F1600' },
  { key: 'S', placement: 'Silver', activeBg: '#9CA3AF', activeFg: '#FFFFFF' },
  { key: 'B', placement: 'Bronze', activeBg: '#CD7F32', activeFg: '#FFFFFF' },
] as const;

export function EventRosterCard({
  event,
  students,
  registrations,
  achievements,
  tournament,
  readOnly = false,
  achievementsReadOnly = false,
  onRegister,
  onUnregister,
  onSaveResult,
  onDeleteAchievement,
  onDeleteEvent,
  openStudent,
  onNotify = undefined,
}) {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [resultStudent, setResultStudent] = React.useState(null);
  const [busyStudentId, setBusyStudentId] = React.useState<string | null>(null);
  const [confirmDeleteEvent, setConfirmDeleteEvent] = React.useState(false);

  const roster = React.useMemo(() => rosterForEvent(event.id, registrations, students), [event.id, registrations, students]);
  const registeredIds = React.useMemo(() => new Set(roster.map((r) => r.student.id)), [roster]);
  const eventResults = achievements.filter((a) => a.event_id === event.id);
  const scoredCount = roster.filter((r) => eventResults.some((a) => a.student_id === r.student.id)).length;
  function findResult(studentId) {
    return eventResults.find((a) => a.student_id === studentId);
  }
  const full = event.category === 'team' && event.team_size && roster.length >= event.team_size;

  const matchingAvailable = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const active = students.filter((s) => !s.left_at && !registeredIds.has(s.id));
    if (!q) return active.slice(0, 6);
    return active.filter((s) => displayName(s).toLowerCase().includes(q) || (s.admission_id || '').toLowerCase().includes(q)).slice(0, 8);
  }, [students, searchQuery, registeredIds]);

  async function addPlayer(student) {
    try {
      await onRegister({ event_id: event.id, student_id: student.id });
      setSearchQuery('');
      onNotify?.(`Added ${displayName(student)} to ${event.name}`);
    } catch (e) {
      onNotify?.(errMsg(e, 'Could not add student to event.'), 'error');
    }
  }

  async function removePlayer(registrationId, student) {
    try {
      await onUnregister(registrationId);
      onNotify?.(`Removed ${displayName(student)} from ${event.name}`);
    } catch (e) {
      onNotify?.(errMsg(e, 'Could not remove student.'), 'error');
    }
  }

  async function quickScore(student, placement: 'Gold' | 'Silver' | 'Bronze') {
    if (!onSaveResult) return;
    const existing = findResult(student.id);
    if (existing?.placement === placement) {
      setResultStudent(student);
      return;
    }
    setBusyStudentId(student.id);
    try {
      await onSaveResult({
        ...(existing ? { id: existing.id } : {}),
        student_id: student.id,
        tournament_id: tournament.id,
        event_id: event.id,
        title: `${event.name} — ${placement}`,
        level: tournament.level,
        date: existing?.date || tournament.date || todayISO(),
        notes: existing?.notes || null,
        placement,
      });
      onNotify?.(`${displayName(student)} → ${placement}`);
    } catch (e) {
      onNotify?.(errMsg(e, 'Could not save result.'), 'error');
    } finally {
      setBusyStudentId(null);
    }
  }

  return (
    <Card className="p-4 mb-3">
      <div className="flex items-start justify-between mb-3 gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold" style={{ color: 'var(--ack-heading)' }}>
            {event.name}
          </p>
          <p className="text-[11px] text-[var(--ack-muted)]">
            {event.category === 'team'
              ? `Team event · ${roster.length}/${event.team_size || '?'} registered`
              : `Individual · ${roster.length} registered`}
            {roster.length > 0 ? ` · ${scoredCount}/${roster.length} scored` : ''}
          </p>
          {event.dates && event.dates.length > 0 && <p className="text-[11px] text-[var(--ack-muted)] mt-0.5">{event.dates.join(' · ')}</p>}
        </div>
        {!readOnly && onDeleteEvent && (
          <button
            onClick={() => setConfirmDeleteEvent(true)}
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: `${DANGER}14` }}
            title="Delete event"
          >
            <Trash2 size={13} color={DANGER} />
          </button>
        )}
      </div>

      <div className="space-y-2 mb-3">
        {roster.map(({ registration, student }) => {
          const result = findResult(student.id);
          const isBusy = busyStudentId === student.id;
          return (
            <div
              key={registration.id}
              className="flex items-center gap-2 bg-[var(--ack-surface-2)] rounded-xl p-2.5 flex-wrap sm:flex-nowrap"
            >
              <Avatar name={displayName(student)} size={30} />
              <button onClick={() => openStudent(student.id)} className="flex-1 min-w-0 text-left">
                <p className="text-xs font-semibold truncate" style={{ color: 'var(--ack-heading)' }}>
                  {displayName(student)}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                  {student.admission_id && <span className="text-[10px] text-[var(--ack-muted)]">{student.admission_id}</span>}
                  {result?.placement && (
                    <span
                      className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                      style={{
                        background: PLACEMENT_STYLE[result.placement]?.bg || 'var(--ack-surface-2)',
                        color: PLACEMENT_STYLE[result.placement]?.fg || 'var(--ack-muted)',
                      }}
                    >
                      {result.placement}
                    </span>
                  )}
                </div>
              </button>

              {!achievementsReadOnly && onSaveResult && (
                <div className="flex items-center gap-1 shrink-0">
                  {QUICK_MEDALS.map((qm) => {
                    const active = result?.placement === qm.placement;
                    return (
                      <button
                        key={qm.key}
                        type="button"
                        disabled={isBusy}
                        onClick={() => quickScore(student, qm.placement)}
                        title={active ? `${qm.placement} (tap to edit/clear)` : `Award ${qm.placement}`}
                        className="w-7 h-7 rounded-lg text-[11px] font-extrabold transition active:scale-90 disabled:opacity-50 border"
                        style={
                          active
                            ? { background: qm.activeBg, color: qm.activeFg, borderColor: qm.activeBg }
                            : { background: 'var(--ack-card)', color: 'var(--ack-muted)', borderColor: 'var(--ack-border)' }
                        }
                      >
                        {qm.key}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setResultStudent(student)}
                    className="px-2 h-7 rounded-lg text-[10px] font-bold border border-[var(--ack-border)] bg-[var(--ack-card)] shrink-0"
                    style={{ color: ROYAL }}
                    title="More placements, notes, or delete"
                  >
                    More
                  </button>
                </div>
              )}

              {!readOnly && onUnregister && (
                <button
                  onClick={() => removePlayer(registration.id, student)}
                  className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                  title="Remove from roster"
                >
                  <X size={12} color="#9CA3AF" />
                </button>
              )}
            </div>
          );
        })}
        {roster.length === 0 && (
          <p className="text-xs text-[var(--ack-muted)] text-center py-3">No players registered for this event yet.</p>
        )}
      </div>

      {!readOnly && onRegister && !full && (
        <div className="pt-2 border-t border-[var(--ack-border)]">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ack-muted)] pointer-events-none" />
            <input
              type="text"
              className={`${inputCls} pl-8 text-xs`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search active students by name or admission ID to add…"
            />
          </div>
          {searchQuery.trim().length > 0 && (
            <div className="mt-2 rounded-xl border border-[var(--ack-border)] overflow-hidden divide-y divide-[var(--ack-border)]">
              {matchingAvailable.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => addPlayer(s)}
                  className="w-full px-3 py-2 flex items-center gap-2 text-left bg-[var(--ack-card)] hover:bg-[var(--ack-surface-2)] transition"
                >
                  <Avatar name={displayName(s)} size={24} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate" style={{ color: 'var(--ack-heading)' }}>
                      {displayName(s)}
                    </p>
                    <p className="text-[10px] text-[var(--ack-muted)]">{s.admission_id || 'No ID'}</p>
                  </div>
                  <BeltBadge belt={s.belt} small />
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white" style={{ background: ROYAL }}>
                    Add
                  </span>
                </button>
              ))}
              {matchingAvailable.length === 0 && (
                <p className="text-xs text-[var(--ack-muted)] text-center py-3">No matching active students available.</p>
              )}
            </div>
          )}
        </div>
      )}
      {full && (
        <p className="text-[11px] text-[var(--ack-muted)] text-center">
          Team is full ({event.team_size}/{event.team_size}).
        </p>
      )}

      {resultStudent && (
        <ResultEntryModal
          student={resultStudent}
          event={event}
          tournament={tournament}
          existing={findResult(resultStudent.id)}
          onClose={() => setResultStudent(null)}
          onSave={onSaveResult}
          onDelete={onDeleteAchievement}
        />
      )}
      {confirmDeleteEvent && (
        <ConfirmDialog
          title="Delete this event?"
          message={`This removes "${event.name}" along with its roster. Any results already entered will stay on the students' profiles but lose their event link.`}
          onCancel={() => setConfirmDeleteEvent(false)}
          onConfirm={async () => {
            try {
              await onDeleteEvent(event.id);
              onNotify?.(`Deleted "${event.name}"`);
            } catch (e) {
              onNotify?.(errMsg(e, 'Could not delete event.'), 'error');
            } finally {
              setConfirmDeleteEvent(false);
            }
          }}
        />
      )}
    </Card>
  );
}

export function TournamentDetailPage({
  tournament,
  thisSeries,
  allSeries,
  students,
  events,
  registrations,
  achievements,
  readOnly = false,
  achievementsReadOnly = false,
  onAddEvent,
  onDeleteEvent,
  onRegister,
  onUnregister,
  onSaveResult,
  onDeleteAchievement,
  onSaveTournament,
  onDeleteTournament,
  onCreateSeries,
  openStudent,
  openSeries,
}) {
  const { showToast, ToastComponent } = useToast();
  const [showAddEvent, setShowAddEvent] = React.useState(false);
  const [showEdit, setShowEdit] = React.useState(false);
  const [showSummary, setShowSummary] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const myEvents = events.filter((e) => e.tournament_id === tournament.id);
  const stats = React.useMemo(
    () => tournamentAnalytics(tournament.id, events, registrations, achievements),
    [tournament.id, events, registrations, achievements]
  );
  const status = tournamentStatus(tournament, todayISO());
  const medalRows = [
    { label: 'Gold', value: stats.medals.Gold, color: GOLD },
    { label: 'Silver', value: stats.medals.Silver, color: '#9CA3AF' },
    { label: 'Bronze', value: stats.medals.Bronze, color: '#CD7F32' },
  ];

  function exportTournamentCsv() {
    const studentMap = new Map<string, { admission_id?: string; name?: string; full_name?: string }>(
      (students || []).map((s) => [s.id, s])
    );
    const eventMap = new Map<string, { name?: string; category?: string }>(myEvents.map((e) => [e.id, e]));
    const rows = (achievements || [])
      .filter((a) => a.tournament_id === tournament.id)
      .map((a) => {
        const st = studentMap.get(a.student_id);
        const ev = eventMap.get(a.event_id);
        return [
          st ? displayName(st) : '',
          st?.admission_id || '',
          ev?.name || a.title || '',
          ev?.category || '',
          a.placement || '',
          a.date || '',
          a.notes || '',
        ];
      });
    const safeName = (tournament.name || 'tournament').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadCSV(`ack-${safeName}-results.csv`, ['Student', 'Admission ID', 'Event', 'Category', 'Placement', 'Date', 'Notes'], rows);
    showToast('Tournament results exported to CSV');
  }

  return (
    <div className="p-4 sm:p-6 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto pb-24 sm:pb-6">
      {ToastComponent}
      <div
        className="rounded-2xl p-5 mb-4 text-white shadow-sm"
        style={{ background: `linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%)` }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              {thisSeries && (
                <button onClick={() => openSeries(thisSeries.id)} className="text-[11px] font-bold" style={{ color: GOLD }}>
                  {thisSeries.name} ↗
                </button>
              )}
              <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-white/15">
                {STATUS_META[status]?.label || 'Scheduled'}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold" style={{ fontFamily: 'Poppins, sans-serif' }}>
              {tournament.name}
            </h1>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap text-[11px] text-white/80">
              <LevelBadge level={tournament.level} />
              {tournament.date && <span>{tournament.date}</span>}
              {tournament.location && <span>· {tournament.location}</span>}
            </div>
          </div>
          {!readOnly && (
            <div className="flex gap-1.5 shrink-0">
              {onSaveTournament && (
                <button
                  onClick={() => setShowEdit(true)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/15 hover:bg-white/25"
                  title="Edit tournament"
                >
                  <Edit3 size={14} color="#fff" />
                </button>
              )}
              {onDeleteTournament && (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center bg-red-500/25 hover:bg-red-500/40"
                  title="Delete tournament"
                >
                  <Trash2 size={14} color="#FECACA" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 mt-4 flex-wrap">
          <button
            onClick={() => setShowSummary(true)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
            style={{ background: GOLD, color: NAVY }}
          >
            <FileText size={13} /> Summary Card
          </button>
          <button
            onClick={exportTournamentCsv}
            className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white"
          >
            <Download size={13} /> Export CSV
          </button>
        </div>
      </div>

      <p className="font-bold text-sm mb-2 flex items-center gap-1.5" style={{ color: 'var(--ack-heading)' }}>
        <PieChartIcon size={15} color={ROYAL} /> Tournament Analytics
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <StatCard icon={Users} label="Participants" value={stats.participants} tint={ROYAL} />
        <StatCard icon={Trophy} label="Results Logged" value={stats.results} tint={GOLD} />
        <StatCard icon={Medal} label="Medals" value={stats.medals.Gold + stats.medals.Silver + stats.medals.Bronze} tint="#D4AF37" />
        <StatCard icon={Calendar} label="Events" value={stats.events} tint={NAVY} />
      </div>

      <Card className="p-4 mb-4">
        <h2 className="text-sm font-bold mb-3" style={{ color: 'var(--ack-heading)' }}>
          Medal Breakdown
        </h2>
        {stats.results === 0 ? (
          <p className="text-xs text-[var(--ack-muted)] text-center py-6">No results entered yet.</p>
        ) : (
          <div className="flex items-center gap-6 flex-wrap justify-center">
            <DonutChart
              segments={medalRows.map((r) => ({ key: r.label, value: r.value, color: r.color }))}
              centerLabel={String(stats.medals.Gold + stats.medals.Silver + stats.medals.Bronze)}
              centerSub="medals"
            />
            <div className="space-y-2.5">
              {medalRows.map((row) => (
                <div key={row.label} className="flex items-center gap-2 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: row.color }} />
                  <span className="font-semibold w-14" style={{ color: 'var(--ack-heading)' }}>
                    {row.label}
                  </span>
                  <span className="text-[var(--ack-muted)] tabular-nums">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {stats.byEvent.length > 0 && (
        <Card className="overflow-hidden mb-4">
          <div className="px-4 py-3 border-b border-[var(--ack-border)]">
            <span className="font-bold text-sm" style={{ color: 'var(--ack-heading)' }}>
              Performance by Event
            </span>
          </div>
          <div className="divide-y divide-[var(--ack-border)]">
            {stats.byEvent.map((row) => (
              <div key={row.event.id} className="px-4 py-3 flex items-center justify-between gap-2 flex-wrap">
                <div className="min-w-0">
                  <p className="text-sm font-semibold" style={{ color: 'var(--ack-heading)' }}>
                    {row.event.name}
                  </p>
                  <p className="text-[11px] text-[var(--ack-muted)]">
                    {row.registered} registered · {row.results}/{row.registered} scored
                  </p>
                </div>
                <MedalPills gold={row.medals.Gold} silver={row.medals.Silver} bronze={row.medals.Bronze} compact />
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="flex items-center justify-between mb-2">
        <p className="font-bold text-sm" style={{ color: 'var(--ack-heading)' }}>
          Events & Roster
        </p>
        {!readOnly && onAddEvent && (
          <button onClick={() => setShowAddEvent(true)} className="text-xs font-semibold flex items-center gap-1" style={{ color: ROYAL }}>
            <Plus size={13} /> Add Event
          </button>
        )}
      </div>
      {myEvents.map((event) => (
        <EventRosterCard
          key={event.id}
          event={event}
          students={students}
          registrations={registrations}
          achievements={achievements}
          tournament={tournament}
          readOnly={readOnly}
          achievementsReadOnly={achievementsReadOnly}
          onRegister={onRegister}
          onUnregister={onUnregister}
          onSaveResult={onSaveResult}
          onDeleteAchievement={onDeleteAchievement}
          onDeleteEvent={onDeleteEvent}
          openStudent={openStudent}
          onNotify={showToast}
        />
      ))}
      {myEvents.length === 0 && (
        <p className="text-xs text-[var(--ack-muted)] text-center py-6">
          No events yet — add Kata, Kumite, or a custom division to start building the roster.
        </p>
      )}

      {showAddEvent && (
        <TournamentEventFormModal
          onClose={() => setShowAddEvent(false)}
          onSave={(e) => onAddEvent({ ...e, tournament_id: tournament.id })}
        />
      )}
      {showEdit && (
        <TournamentFormModal
          series={allSeries}
          existing={tournament}
          onCreateSeries={onCreateSeries}
          onClose={() => setShowEdit(false)}
          onSave={onSaveTournament}
        />
      )}
      {showSummary && (
        <TournamentSummaryModal
          tournament={tournament}
          thisSeries={thisSeries}
          stats={stats}
          events={events}
          registrations={registrations}
          students={students}
          achievements={achievements}
          onClose={() => setShowSummary(false)}
        />
      )}
      {confirmDelete && (
        <ConfirmDialog
          title="Delete this tournament?"
          message="This removes the tournament, its events, and its roster. Results already recorded on student profiles stay, but lose their tournament/event link."
          onCancel={() => setConfirmDelete(false)}
          onConfirm={async () => {
            try {
              await onDeleteTournament(tournament.id);
              showToast('Tournament deleted');
            } catch (e) {
              showToast(errMsg(e, 'Could not delete tournament.'), 'error');
            } finally {
              setConfirmDelete(false);
            }
          }}
        />
      )}
    </div>
  );
}

export function SeriesFormModal({ existing = undefined, onClose, onSave }) {
  const [name, setName] = React.useState(existing?.name || '');
  const [level, setLevel] = React.useState(existing?.level || 'School');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  async function submit() {
    setError('');
    if (!name.trim()) {
      setError('Give the series a name (e.g. "Senior School Championship").');
      return;
    }
    setSaving(true);
    try {
      await onSave({ ...(existing ? { id: existing.id } : {}), name: name.trim(), level });
      onClose();
    } catch (e) {
      setError(errMsg(e, 'Could not save series.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={existing ? 'Edit Tournament Series' : 'New Tournament Series'} onClose={onClose}>
      <p className="text-xs text-[var(--ack-muted)] mb-3">
        Group recurring tournaments (e.g. &ldquo;All-Island Championship&rdquo;) to track year-over-year medals and participation.
      </p>
      <Field label="Series name">
        <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Senior School Championship" />
      </Field>
      <Field label="Default level">
        <select className={inputCls} value={level} onChange={(e) => setLevel(e.target.value)}>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </Field>
      {error && <p className="text-xs text-red-600 mb-3 font-medium">{error}</p>}
      <PrimaryButton onClick={submit} disabled={saving} className="w-full" style={{ background: ROYAL }}>
        {saving ? 'Saving…' : existing ? 'Save Changes' : 'Create Series'}
      </PrimaryButton>
    </Modal>
  );
}

export function SeriesDetailPage({
  series,
  tournaments,
  events,
  registrations,
  achievements,
  readOnly = false,
  openTournament,
  onUpdateTournament,
  onDeleteTournament,
  onUpdateSeries = undefined,
  onDeleteSeries = undefined,
}) {
  const { showToast, ToastComponent } = useToast();
  const [editingTournament, setEditingTournament] = React.useState(null);
  const [deletingTournament, setDeletingTournament] = React.useState(null);
  const [editingSeries, setEditingSeries] = React.useState(false);
  const [deletingSeries, setDeletingSeries] = React.useState(false);

  const rows = React.useMemo(
    () => seriesYearlyStats(series.id, tournaments, events, registrations, achievements),
    [series.id, tournaments, events, registrations, achievements]
  );

  function yearLabel(t) {
    return (t.date || '').slice(0, 4) || t.name;
  }
  const medalsSeries = rows.map((r) => ({
    label: yearLabel(r.tournament),
    rate: r.medals.Gold + r.medals.Silver + r.medals.Bronze,
    total: 1,
  }));
  const participantsSeries = rows.map((r) => ({ label: yearLabel(r.tournament), rate: r.participants, total: 1 }));
  const maxMedals = Math.max(5, ...medalsSeries.map((d) => d.rate));
  const maxParticipants = Math.max(5, ...participantsSeries.map((d) => d.rate));

  const totalGold = rows.reduce((s, r) => s + r.medals.Gold, 0);
  const totalSilver = rows.reduce((s, r) => s + r.medals.Silver, 0);
  const totalBronze = rows.reduce((s, r) => s + r.medals.Bronze, 0);
  const bestYear = rows.length
    ? [...rows].sort((a, b) => b.medals.Gold + b.medals.Silver + b.medals.Bronze - (a.medals.Gold + a.medals.Silver + a.medals.Bronze))[0]
    : null;

  return (
    <div className="p-4 sm:p-6 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto pb-24 sm:pb-6">
      {ToastComponent}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h1
            className="text-xl font-extrabold mb-1 flex items-center gap-2"
            style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}
          >
            <Medal size={20} color={GOLD} /> <span className="truncate">{series.name}</span>
          </h1>
          <div className="flex items-center gap-2 flex-wrap">
            {series.level && <LevelBadge level={series.level} />}
            <p className="text-xs text-[var(--ack-muted)]">
              {rows.length} edition{rows.length === 1 ? '' : 's'} tracked · Year-over-year performance
            </p>
          </div>
        </div>
        {!readOnly && (onUpdateSeries || onDeleteSeries) && (
          <div className="flex gap-1.5 shrink-0">
            {onUpdateSeries && (
              <button
                type="button"
                onClick={() => setEditingSeries(true)}
                className="w-8 h-8 rounded-lg flex items-center justify-center border border-[var(--ack-border)] bg-[var(--ack-card)] hover:bg-[var(--ack-surface-2)]"
                title="Rename / edit series"
              >
                <Edit2 size={14} color={ROYAL} />
              </button>
            )}
            {onDeleteSeries && (
              <button
                type="button"
                onClick={() => setDeletingSeries(true)}
                className="w-8 h-8 rounded-lg flex items-center justify-center border border-[var(--ack-border)] bg-[var(--ack-card)] hover:bg-[var(--ack-surface-2)]"
                title="Delete series"
              >
                <Trash2 size={14} color={DANGER} />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <StatCard icon={Trophy} label="Total Gold" value={totalGold} tint={GOLD} />
        <StatCard icon={Medal} label="Total Silver" value={totalSilver} tint="#9CA3AF" />
        <StatCard icon={Award} label="Total Bronze" value={totalBronze} tint="#CD7F32" />
        <StatCard icon={TrendingUp} label="Best Year" value={bestYear ? yearLabel(bestYear.tournament) : '—'} tint={ROYAL} />
      </div>

      <Card className="p-4 mb-4">
        <h2 className="text-sm font-bold mb-3" style={{ color: 'var(--ack-heading)' }}>
          Medals by Year
        </h2>
        <TrendBarChart data={medalsSeries} color={GOLD} suffix="" maxValue={maxMedals} barMinWidth={60} />
      </Card>

      <Card className="p-4 mb-4">
        <h2 className="text-sm font-bold mb-3" style={{ color: 'var(--ack-heading)' }}>
          Participants by Year
        </h2>
        <TrendBarChart data={participantsSeries} color={ROYAL} suffix="" maxValue={maxParticipants} barMinWidth={60} />
      </Card>

      <Card className="overflow-hidden mb-4">
        <div className="px-4 py-3 border-b border-[var(--ack-border)]">
          <span className="font-bold text-sm" style={{ color: 'var(--ack-heading)' }}>
            By Edition
          </span>
        </div>
        <div className="divide-y divide-[var(--ack-border)]">
          {rows.map((r) => (
            <div key={r.tournament.id} className="px-4 py-3 flex items-center justify-between gap-2">
              <button onClick={() => openTournament(r.tournament.id)} className="flex-1 flex items-center justify-between text-left gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--ack-heading)' }}>
                    {r.tournament.name}
                  </p>
                  <p className="text-[11px] text-[var(--ack-muted)]">
                    {r.tournament.date || 'No date set'} · {r.participants} competed
                  </p>
                </div>
                <MedalPills gold={r.medals.Gold} silver={r.medals.Silver} bronze={r.medals.Bronze} compact />
              </button>
              {!readOnly && (
                <div className="flex gap-1 ml-1 shrink-0">
                  {onUpdateTournament && (
                    <button
                      onClick={() => setEditingTournament(r.tournament)}
                      className="p-1 rounded hover:bg-[var(--ack-card)] transition-colors"
                      title="Edit tournament"
                    >
                      <Edit2 size={14} color={ROYAL} />
                    </button>
                  )}
                  {onDeleteTournament && (
                    <button
                      onClick={() => setDeletingTournament(r.tournament)}
                      className="p-1 rounded hover:bg-[var(--ack-card)] transition-colors"
                      title="Delete tournament"
                    >
                      <Trash2 size={14} color="#ef4444" />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
          {rows.length === 0 && (
            <p className="p-4 text-sm text-[var(--ack-muted)] text-center">No tournaments recorded for this series yet.</p>
          )}
        </div>
      </Card>

      {editingTournament && (
        <TournamentFormModal
          series={[series]}
          existing={editingTournament}
          onClose={() => setEditingTournament(null)}
          onSave={async (t) => {
            await onUpdateTournament(t);
            setEditingTournament(null);
          }}
          onCreateSeries={undefined}
        />
      )}

      {deletingTournament && (
        <ConfirmDialog
          title="Delete Tournament?"
          message={`Remove "${deletingTournament.name}" from ${series.name}? This will also delete all events, registrations, and results for this tournament. This cannot be undone.`}
          confirmLabel="Delete Tournament"
          onCancel={() => setDeletingTournament(null)}
          onConfirm={async () => {
            try {
              await onDeleteTournament(deletingTournament.id);
              showToast('Tournament deleted');
            } catch (e) {
              showToast(errMsg(e, 'Could not delete tournament.'), 'error');
            } finally {
              setDeletingTournament(null);
            }
          }}
        />
      )}

      {editingSeries && (
        <SeriesFormModal
          existing={series}
          onClose={() => setEditingSeries(false)}
          onSave={async (s) => {
            await onUpdateSeries(s);
            showToast('Series updated!');
          }}
        />
      )}

      {deletingSeries && (
        <ConfirmDialog
          title="Delete this series?"
          message={`Remove "${series.name}"? Tournaments in this series will be kept as standalone tournaments (no results are deleted).`}
          confirmLabel="Delete Series"
          onCancel={() => setDeletingSeries(false)}
          onConfirm={async () => {
            try {
              await onDeleteSeries(series.id);
              showToast('Series deleted');
            } catch (e) {
              showToast(errMsg(e, 'Could not delete series.'), 'error');
            } finally {
              setDeletingSeries(false);
            }
          }}
        />
      )}
    </div>
  );
}

export function AchievementsView({
  students = [],
  tournaments = [],
  tournamentSeries = [],
  events = [],
  registrations = [],
  achievements = [],
  onAddTournament,
  onUpdateTournament,
  onDeleteTournament,
  onCreateSeries,
  onUpdateSeries = undefined,
  onDeleteSeries = undefined,
  onAddAchievement,
  onUpdateAchievement,
  onDeleteAchievement,
  autoOpenAdd,
  onConsumeAutoOpen,
  openTournament,
  openSeries,
  openStudent,
  readOnly = false,
  achievementsReadOnly = false,
}) {
  const { showToast, ToastComponent } = useToast();
  const [subTab, setSubTab] = React.useState<'tournaments' | 'results' | 'hof'>('tournaments');
  const [showAddTournament, setShowAddTournament] = React.useState(false);
  const [editingTournament, setEditingTournament] = React.useState(null);
  const [deletingTournament, setDeletingTournament] = React.useState(null);
  const [showAddSeries, setShowAddSeries] = React.useState(false);
  const [editingSeries, setEditingSeries] = React.useState(null);
  const [deletingSeries, setDeletingSeries] = React.useState(null);
  const [showLogAchievement, setShowLogAchievement] = React.useState(false);
  const [editingAchievement, setEditingAchievement] = React.useState(null);
  const [deletingAchievement, setDeletingAchievement] = React.useState(null);

  // Filters
  const [tQuery, setTQuery] = React.useState('');
  const [tStatus, setTStatus] = React.useState<'all' | 'upcoming' | 'past'>('all');
  const [tLevel, setTLevel] = React.useState('all');

  const [rQuery, setRQuery] = React.useState('');
  const [rLevel, setRLevel] = React.useState('all');
  const [rPlacement, setRPlacement] = React.useState('all');
  const [rYear, setRYear] = React.useState('all');

  const [hofYear, setHofYear] = React.useState('all');
  const [hofLevel, setHofLevel] = React.useState('all');

  React.useEffect(() => {
    if (autoOpenAdd) {
      setShowAddTournament(true);
      onConsumeAutoOpen?.();
    }
  }, [autoOpenAdd, onConsumeAutoOpen]);

  const today = todayISO();
  const { byTournament, totals } = React.useMemo(() => buildMedalIndex(achievements), [achievements]);
  const studentMap = React.useMemo(() => new Map((students || []).map((s) => [s.id, s])), [students]);
  const seriesMap = React.useMemo(() => new Map((tournamentSeries || []).map((s) => [s.id, s])), [tournamentSeries]);

  const eventCountByTournament = React.useMemo(() => {
    const map = new Map<string, number>();
    const eventToTournament = new Map<string, string>();
    (events || []).forEach((e) => {
      eventToTournament.set(e.id, e.tournament_id);
      map.set(e.tournament_id, (map.get(e.tournament_id) || 0) + 1);
    });
    const participantSets = new Map<string, Set<string>>();
    (registrations || []).forEach((r) => {
      const tid = eventToTournament.get(r.event_id);
      if (!tid) return;
      let set = participantSets.get(tid);
      if (!set) {
        set = new Set();
        participantSets.set(tid, set);
      }
      set.add(r.student_id);
    });
    return { events: map, participants: participantSets };
  }, [events, registrations]);

  const upcomingCount = React.useMemo(
    () =>
      tournaments.filter((t) => {
        const st = tournamentStatus(t, today);
        return st === 'upcoming' || st === 'today';
      }).length,
    [tournaments, today]
  );

  const achievementYears = React.useMemo(() => {
    const yrs = new Set<string>();
    achievements.forEach((a) => {
      if (typeof a?.date === 'string' && /^\d{4}/.test(a.date)) yrs.add(a.date.slice(0, 4));
    });
    return Array.from(yrs).sort((a, b) => b.localeCompare(a));
  }, [achievements]);

  const filteredTournaments = React.useMemo(() => {
    const q = tQuery.trim().toLowerCase();
    return [...tournaments]
      .filter((t) => {
        const st = tournamentStatus(t, today);
        if (tStatus === 'upcoming' && st !== 'upcoming' && st !== 'today') return false;
        if (tStatus === 'past' && st !== 'past') return false;
        if (tLevel !== 'all' && t.level !== tLevel) return false;
        if (!q) return true;
        return (t.name || '').toLowerCase().includes(q) || (t.location || '').toLowerCase().includes(q);
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [tournaments, tQuery, tStatus, tLevel, today]);

  const seriesWithStats = React.useMemo(() => {
    return tournamentSeries
      .map((s) => {
        const editions = tournaments.filter((t) => t.series_id === s.id);
        let gold = 0,
          silver = 0,
          bronze = 0;
        editions.forEach((t) => {
          const m = byTournament.get(t.id);
          if (m) {
            gold += m.Gold;
            silver += m.Silver;
            bronze += m.Bronze;
          }
        });
        return { series: s, count: editions.length, gold, silver, bronze };
      })
      .sort((a, b) => (a.series.name || '').localeCompare(b.series.name || ''));
  }, [tournamentSeries, tournaments, byTournament]);

  const filteredResults = React.useMemo(() => {
    const q = rQuery.trim().toLowerCase();
    return [...achievements]
      .filter((a) => {
        if (rLevel !== 'all' && a.level !== rLevel) return false;
        if (rPlacement !== 'all' && a.placement !== rPlacement) return false;
        if (rYear !== 'all' && !(typeof a.date === 'string' && a.date.startsWith(rYear))) return false;
        if (!q) return true;
        const st = studentMap.get(a.student_id);
        return (
          (a.title || '').toLowerCase().includes(q) ||
          (a.notes || '').toLowerCase().includes(q) ||
          (st ? displayName(st).toLowerCase().includes(q) : false)
        );
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [achievements, rQuery, rLevel, rPlacement, rYear, studentMap]);

  const leaderboard = React.useMemo(
    () => buildLeaderboard(students, achievements, { year: hofYear, level: hofLevel }).slice(0, 15),
    [students, achievements, hofYear, hofLevel]
  );

  const medalsByLevel = React.useMemo(() => {
    const counts = new Map<string, number>();
    achievements.forEach((a) => {
      if (hofYear !== 'all' && !(typeof a.date === 'string' && a.date.startsWith(hofYear))) return;
      if (a.placement !== 'Gold' && a.placement !== 'Silver' && a.placement !== 'Bronze') return;
      const lvl = a.level || 'Other';
      counts.set(lvl, (counts.get(lvl) || 0) + 1);
    });
    return LEVELS.map((lvl) => ({ label: lvl.slice(0, 6), rate: counts.get(lvl) || 0, total: counts.get(lvl) || 0 }));
  }, [achievements, hofYear]);
  const maxLevelMedals = Math.max(5, ...medalsByLevel.map((d) => d.rate));

  function exportAllResultsCsv() {
    const rows = filteredResults.map((a) => {
      const st = studentMap.get(a.student_id);
      return [
        st ? displayName(st) : '',
        st?.admission_id || '',
        a.title || '',
        a.level || '',
        a.placement || '',
        a.date || '',
        a.notes || '',
      ];
    });
    downloadCSV(
      `ack-achievements-${today}.csv`,
      ['Student', 'Admission ID', 'Competition / Event', 'Level', 'Placement', 'Date', 'Notes'],
      rows
    );
    showToast(`Exported ${rows.length} result${rows.length === 1 ? '' : 's'} to CSV`);
  }

  return (
    <div className="p-4 sm:p-6 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto pb-24 sm:pb-6">
      {ToastComponent}
      <ClubMedalBanner
        totals={totals}
        tournamentCount={tournaments.length}
        upcomingCount={upcomingCount}
        onNewTournament={!readOnly && onAddTournament ? () => setShowAddTournament(true) : undefined}
        onLogAchievement={!achievementsReadOnly && onAddAchievement ? () => setShowLogAchievement(true) : undefined}
      />

      {/* Segmented tabs */}
      <div className="flex gap-1 p-1 rounded-xl mb-4" style={{ background: 'var(--ack-surface-2)' }}>
        {(
          [
            { id: 'tournaments', label: 'Tournaments', count: tournaments.length },
            { id: 'results', label: 'All Results', count: achievements.length },
            { id: 'hof', label: 'Hall of Fame', count: leaderboard.length },
          ] as const
        ).map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              className="flex-1 py-2 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5"
              style={active ? { background: ROYAL, color: '#fff' } : { color: 'var(--ack-muted)' }}
            >
              <span className="truncate">{tab.label}</span>
              <span
                className="text-[10px] px-1.5 py-0.2 rounded-full tabular-nums hidden sm:inline"
                style={{ background: active ? 'rgba(255,255,255,0.2)' : 'var(--ack-border)', color: active ? '#fff' : 'var(--ack-muted)' }}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: TOURNAMENTS */}
      {subTab === 'tournaments' && (
        <>
          {(seriesWithStats.length > 0 || (!readOnly && onCreateSeries)) && (
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: 'var(--ack-muted)' }}>
                  Recurring Series
                </p>
                {!readOnly && onCreateSeries && (
                  <button
                    type="button"
                    onClick={() => setShowAddSeries(true)}
                    className="text-xs font-semibold flex items-center gap-1"
                    style={{ color: ROYAL }}
                  >
                    <Plus size={13} /> New Series
                  </button>
                )}
              </div>
              {seriesWithStats.length > 0 ? (
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {seriesWithStats.map(({ series, count, gold, silver, bronze }) => (
                    <div
                      key={series.id}
                      className="shrink-0 px-3.5 py-2.5 rounded-xl text-left border border-[var(--ack-border)] bg-[var(--ack-card)] hover:border-[#245477]/40 transition min-w-[180px]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button onClick={() => openSeries(series.id)} className="text-left flex-1 min-w-0">
                          <p className="text-xs font-bold truncate" style={{ color: ROYAL }}>
                            {series.name}
                          </p>
                          <p className="text-[10px] text-[var(--ack-muted)] mb-1.5">
                            {count} edition{count === 1 ? '' : 's'}
                            {count > 0 ? ' · view trends' : ''}
                          </p>
                        </button>
                        {!readOnly && (onUpdateSeries || onDeleteSeries) && (
                          <div className="flex items-center gap-0.5 shrink-0">
                            {onUpdateSeries && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingSeries(series);
                                }}
                                className="p-1 rounded hover:bg-[var(--ack-surface-2)] transition"
                                title="Rename / edit series"
                              >
                                <Edit2 size={12} color={ROYAL} />
                              </button>
                            )}
                            {onDeleteSeries && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeletingSeries(series);
                                }}
                                className="p-1 rounded hover:bg-[var(--ack-surface-2)] transition"
                                title="Delete series"
                              >
                                <Trash2 size={12} color={DANGER} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      <button onClick={() => openSeries(series.id)} className="text-left w-full">
                        <MedalPills gold={gold} silver={silver} bronze={bronze} compact />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--ack-muted)] py-2">
                  No tournament series yet — click &ldquo;+ New Series&rdquo; to group annual championships.
                </p>
              )}
            </div>
          )}

          <div className="flex gap-2 mb-3 flex-wrap items-center">
            <div className="relative flex-1 min-w-[180px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ack-muted)] pointer-events-none" />
              <input
                type="text"
                className={`${inputCls} pl-8 text-xs`}
                placeholder="Search tournaments or venues…"
                value={tQuery}
                onChange={(e) => setTQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-1">
              {(['all', 'upcoming', 'past'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setTStatus(st)}
                  className="px-2.5 py-1.5 rounded-full text-[11px] font-bold capitalize"
                  style={
                    tStatus === st
                      ? { background: ROYAL, color: '#fff' }
                      : { background: 'var(--ack-surface-2)', color: 'var(--ack-muted)' }
                  }
                >
                  {st}
                </button>
              ))}
            </div>
            <select
              value={tLevel}
              onChange={(e) => setTLevel(e.target.value)}
              className="text-xs font-semibold rounded-full px-3 py-1.5 border border-[var(--ack-border)] bg-[var(--ack-card)]"
              style={{ color: 'var(--ack-heading)' }}
            >
              <option value="all">All Levels</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {filteredTournaments.map((t) => {
              const m = byTournament.get(t.id) || { Gold: 0, Silver: 0, Bronze: 0 };
              const s = seriesMap.get(t.series_id);
              const st = tournamentStatus(t, today);
              const evCount = eventCountByTournament.events.get(t.id) || 0;
              const pCount = eventCountByTournament.participants.get(t.id)?.size || 0;
              return (
                <Card key={t.id} className="p-4 hover:border-[#245477]/30 transition">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <button onClick={() => openTournament(t.id)} className="min-w-0 flex-1 text-left">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        {s && (
                          <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color: ROYAL }}>
                            {s.name}
                          </span>
                        )}
                        <StatusBadge status={st} />
                      </div>
                      <p className="font-bold text-sm truncate" style={{ color: 'var(--ack-heading)' }}>
                        {t.name}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap text-[11px] text-[var(--ack-muted)]">
                        <LevelBadge level={t.level} />
                        <span>{t.date || 'Date TBD'}</span>
                        {t.location && <span>· {t.location}</span>}
                        <span>
                          · {evCount} event{evCount === 1 ? '' : 's'}
                        </span>
                        <span>· {pCount} entered</span>
                      </div>
                    </button>
                    <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                      <MedalPills gold={m.Gold} silver={m.Silver} bronze={m.Bronze} />
                      {!readOnly && (onUpdateTournament || onDeleteTournament) && (
                        <div className="flex items-center gap-1 ml-1">
                          {onUpdateTournament && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingTournament(t);
                              }}
                              className="p-1.5 rounded-lg hover:bg-[var(--ack-surface-2)] transition"
                              title="Edit tournament"
                            >
                              <Edit2 size={14} color={ROYAL} />
                            </button>
                          )}
                          {onDeleteTournament && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingTournament(t);
                              }}
                              className="p-1.5 rounded-lg hover:bg-[var(--ack-surface-2)] transition"
                              title="Delete tournament"
                            >
                              <Trash2 size={14} color={DANGER} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
            {filteredTournaments.length === 0 && (
              <p className="text-sm text-[var(--ack-muted)] py-10 text-center">
                {tournaments.length === 0
                  ? 'No tournaments recorded yet — click "+ New Tournament" above to get started.'
                  : 'No tournaments match your current filters.'}
              </p>
            )}
          </div>
        </>
      )}

      {/* TAB 2: ALL RESULTS */}
      {subTab === 'results' && (
        <>
          <div className="flex gap-2 mb-3 flex-wrap items-center">
            <div className="relative flex-1 min-w-[180px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ack-muted)] pointer-events-none" />
              <input
                type="text"
                className={`${inputCls} pl-8 text-xs`}
                placeholder="Search student, event, or notes…"
                value={rQuery}
                onChange={(e) => setRQuery(e.target.value)}
              />
            </div>
            <select
              value={rLevel}
              onChange={(e) => setRLevel(e.target.value)}
              className="text-xs font-semibold rounded-full px-3 py-1.5 border border-[var(--ack-border)] bg-[var(--ack-card)]"
              style={{ color: 'var(--ack-heading)' }}
            >
              <option value="all">All Levels</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <select
              value={rPlacement}
              onChange={(e) => setRPlacement(e.target.value)}
              className="text-xs font-semibold rounded-full px-3 py-1.5 border border-[var(--ack-border)] bg-[var(--ack-card)]"
              style={{ color: 'var(--ack-heading)' }}
            >
              <option value="all">All Placements</option>
              {PLACEMENTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={rYear}
              onChange={(e) => setRYear(e.target.value)}
              className="text-xs font-semibold rounded-full px-3 py-1.5 border border-[var(--ack-border)] bg-[var(--ack-card)]"
              style={{ color: 'var(--ack-heading)' }}
            >
              <option value="all">All Years</option>
              {achievementYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <button
              onClick={exportAllResultsCsv}
              className="px-3 py-1.5 rounded-full text-xs font-bold border border-[var(--ack-border)] bg-[var(--ack-card)] flex items-center gap-1.5"
              style={{ color: ROYAL }}
            >
              <Download size={13} /> CSV
            </button>
          </div>

          <div className="space-y-2.5">
            {filteredResults.map((a) => {
              const st = studentMap.get(a.student_id);
              return (
                <Card key={a.id} className="p-3.5 flex items-start gap-3">
                  <Avatar name={st ? displayName(st) : '?'} size={36} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <button
                          onClick={() => st && openStudent?.(st.id)}
                          className="text-sm font-bold truncate hover:underline text-left block"
                          style={{ color: 'var(--ack-heading)' }}
                        >
                          {st ? displayName(st) : 'Unknown Student'}
                        </button>
                        <p className="text-xs font-medium text-[var(--ack-text)] truncate">{a.title}</p>
                      </div>
                      {!achievementsReadOnly && (
                        <div className="flex gap-1 shrink-0">
                          {onUpdateAchievement && (
                            <button
                              onClick={() => setEditingAchievement(a)}
                              className="p-1.5 rounded-lg hover:bg-[var(--ack-surface-2)]"
                              title="Edit achievement"
                            >
                              <Edit2 size={13} color={ROYAL} />
                            </button>
                          )}
                          {onDeleteAchievement && (
                            <button
                              onClick={() => setDeletingAchievement(a)}
                              className="p-1.5 rounded-lg hover:bg-[var(--ack-surface-2)]"
                              title="Delete achievement"
                            >
                              <Trash2 size={13} color={DANGER} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <LevelBadge level={a.level} />
                      {a.placement && (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{
                            background: PLACEMENT_STYLE[a.placement]?.bg || 'var(--ack-surface-2)',
                            color: PLACEMENT_STYLE[a.placement]?.fg || 'var(--ack-muted)',
                          }}
                        >
                          {a.placement}
                        </span>
                      )}
                      <span className="text-[11px] text-[var(--ack-muted)]">{a.date}</span>
                    </div>
                    {a.notes && <p className="text-[11px] text-[var(--ack-muted)] mt-1">{a.notes}</p>}
                  </div>
                </Card>
              );
            })}
            {filteredResults.length === 0 && (
              <p className="text-sm text-[var(--ack-muted)] py-10 text-center">No achievements match your current filters.</p>
            )}
          </div>
        </>
      )}

      {/* TAB 3: HALL OF FAME */}
      {subTab === 'hof' && (
        <>
          <div className="flex gap-2 mb-4 flex-wrap">
            <select
              value={hofYear}
              onChange={(e) => setHofYear(e.target.value)}
              className="text-xs font-semibold rounded-full px-3 py-1.5 border border-[var(--ack-border)] bg-[var(--ack-card)]"
              style={{ color: 'var(--ack-heading)' }}
            >
              <option value="all">All Time</option>
              {achievementYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <select
              value={hofLevel}
              onChange={(e) => setHofLevel(e.target.value)}
              className="text-xs font-semibold rounded-full px-3 py-1.5 border border-[var(--ack-border)] bg-[var(--ack-card)]"
              style={{ color: 'var(--ack-heading)' }}
            >
              <option value="all">All Levels</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <Card className="p-4 mb-4">
            <h2 className="text-sm font-bold mb-1 flex items-center gap-1.5" style={{ color: 'var(--ack-heading)' }}>
              <Trophy size={15} color={GOLD} /> Top Medalists Leaderboard
            </h2>
            <p className="text-[11px] text-[var(--ack-muted)] mb-3">Ranked by Gold → Silver → Bronze</p>
            {leaderboard.length === 0 ? (
              <p className="text-xs text-[var(--ack-muted)] text-center py-6">No medal records for this filter yet.</p>
            ) : (
              <div className="space-y-2">
                {leaderboard.map((row, idx) => {
                  const st = row.student as { id: string; belt?: string; left_at?: string | null };
                  const podiumBg = idx === 0 ? '#D4AF371F' : idx === 1 ? '#9CA3AF20' : idx === 2 ? '#CD7F321E' : 'var(--ack-surface-2)';
                  const rankColor = idx === 0 ? '#9A6F04' : idx === 1 ? '#4B5563' : idx === 2 ? '#9A4E1C' : 'var(--ack-muted)';
                  return (
                    <button
                      key={st.id}
                      onClick={() => openStudent?.(st.id)}
                      className="w-full flex items-center gap-2.5 p-2.5 rounded-xl text-left transition hover:opacity-90"
                      style={{ background: podiumBg }}
                    >
                      <span className="w-7 text-xs font-extrabold text-center tabular-nums shrink-0" style={{ color: rankColor }}>
                        #{idx + 1}
                      </span>
                      <Avatar name={displayName(st)} size={32} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold truncate" style={{ color: 'var(--ack-heading)' }}>
                          {displayName(st)}
                          {st.left_at && <span className="ml-1.5 text-[9px] font-bold uppercase text-[var(--ack-muted)]">former</span>}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {st.belt && <BeltBadge belt={st.belt} small />}
                          <span className="text-[10px] text-[var(--ack-muted)]">{row.total} total medals</span>
                        </div>
                      </div>
                      <MedalPills gold={row.medals.Gold} silver={row.medals.Silver} bronze={row.medals.Bronze} compact />
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="text-sm font-bold mb-3" style={{ color: 'var(--ack-heading)' }}>
              Medals by Competition Level
            </h2>
            <TrendBarChart data={medalsByLevel} color={ROYAL} suffix="" maxValue={maxLevelMedals} barMinWidth={56} />
          </Card>
        </>
      )}

      {showAddTournament && (
        <TournamentFormModal
          series={tournamentSeries}
          onCreateSeries={onCreateSeries}
          onClose={() => setShowAddTournament(false)}
          onSave={async (t) => {
            const created = await onAddTournament(t);
            if (created?.id) openTournament(created.id);
          }}
        />
      )}

      {editingTournament && (
        <TournamentFormModal
          series={tournamentSeries}
          existing={editingTournament}
          onCreateSeries={onCreateSeries}
          onClose={() => setEditingTournament(null)}
          onSave={async (t) => {
            await onUpdateTournament(t);
            setEditingTournament(null);
            showToast('Tournament updated!');
          }}
        />
      )}

      {deletingTournament && (
        <ConfirmDialog
          title="Delete this tournament?"
          message={`Remove "${deletingTournament.name}" along with its events, registrations, and linked results? This cannot be undone.`}
          confirmLabel="Delete Tournament"
          onCancel={() => setDeletingTournament(null)}
          onConfirm={async () => {
            try {
              await onDeleteTournament(deletingTournament.id);
              showToast('Tournament deleted');
            } catch (e) {
              showToast(errMsg(e, 'Could not delete tournament.'), 'error');
            } finally {
              setDeletingTournament(null);
            }
          }}
        />
      )}

      {showAddSeries && (
        <SeriesFormModal
          onClose={() => setShowAddSeries(false)}
          onSave={async (s) => {
            await onCreateSeries(s);
            showToast('Series created!');
          }}
        />
      )}

      {editingSeries && (
        <SeriesFormModal
          existing={editingSeries}
          onClose={() => setEditingSeries(null)}
          onSave={async (s) => {
            await onUpdateSeries(s);
            showToast('Series updated!');
          }}
        />
      )}

      {deletingSeries && (
        <ConfirmDialog
          title="Delete this series?"
          message={`Remove "${deletingSeries.name}"? Tournaments in this series will be kept as standalone tournaments (no results are deleted).`}
          confirmLabel="Delete Series"
          onCancel={() => setDeletingSeries(null)}
          onConfirm={async () => {
            try {
              await onDeleteSeries(deletingSeries.id);
              showToast('Series deleted');
            } catch (e) {
              showToast(errMsg(e, 'Could not delete series.'), 'error');
            } finally {
              setDeletingSeries(null);
            }
          }}
        />
      )}

      {showLogAchievement && (
        <AddAchievementModal
          students={students}
          tournaments={tournaments}
          onClose={() => setShowLogAchievement(false)}
          onSave={async (data) => {
            await onAddAchievement(data);
            setShowLogAchievement(false);
            showToast('Achievement logged!');
          }}
        />
      )}

      {editingAchievement && (
        <AddAchievementModal
          students={students}
          tournaments={tournaments}
          existing={editingAchievement}
          onClose={() => setEditingAchievement(null)}
          onSave={async (data) => {
            await onUpdateAchievement(data);
            setEditingAchievement(null);
            showToast('Achievement updated!');
          }}
        />
      )}

      {deletingAchievement && (
        <ConfirmDialog
          title="Delete achievement?"
          message={`Remove "${deletingAchievement.title}"? This cannot be undone.`}
          confirmLabel="Delete"
          onCancel={() => setDeletingAchievement(null)}
          onConfirm={async () => {
            try {
              await onDeleteAchievement(deletingAchievement.id);
              showToast('Achievement deleted');
            } catch (e) {
              showToast(errMsg(e, 'Could not delete achievement.'), 'error');
            } finally {
              setDeletingAchievement(null);
            }
          }}
        />
      )}
    </div>
  );
}

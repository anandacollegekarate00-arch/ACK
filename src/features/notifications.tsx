import React from 'react';
import { Trophy, Bell, Edit3 } from '../icons';
import { Card } from '../components/ui';
import { fieldLabelFor } from '../lib/changeRequests';
import { GOLD, DANGER, ROYAL } from '../lib/theme';
import { displayName } from '../lib/identity';

export function computeNotifications(students, attendance, achievements, changeRequests = []) {
  const items = [];
  // Former members (left_at) don't get absence nudges — they've left the
  // club, so a stale absent mark from their last days shouldn't nag the coach.
  const activeIds = new Set(students.filter((s) => !s.left_at).map((s) => s.id));
  function studentName(id) {
    return displayName(students.find((s) => s.id === id)) || 'A student';
  }

  // Pending parent info update requests — highest priority for captains/staff.
  (Array.isArray(changeRequests) ? changeRequests : [])
    .filter((r) => r && r.status === 'pending')
    .forEach((r) => {
      const submitted = r.submitted_at || '';
      const dateStr = submitted ? submitted.slice(0, 10) : '';
      items.push({
        id: `req-${r.id}`,
        type: 'Updates',
        icon: Edit3,
        tint: ROYAL,
        text: `${r.parent_name || 'A parent'} requested ${fieldLabelFor(r.field_name)} update for ${r.student_name || studentName(r.student_id)}: ${r.old_value ? `${r.old_value} → ` : ''}${r.new_value}`,
        date: dateStr,
        timestamp: submitted,
      });
    });

  [...achievements]
    .sort((a, b) => (b?.date || '').localeCompare(a?.date || ''))
    .slice(0, 8)
    .forEach((a) => {
      items.push({
        id: `ach-${a.id}`,
        type: 'Achievement',
        icon: Trophy,
        tint: GOLD,
        text: `${studentName(a.student_id)} logged ${a.title}${a.placement ? ' — ' + a.placement : ''}`,
        date: a.date || '',
        timestamp: a.date || '',
      });
    });
  const recentDate = attendance.length
    ? [...attendance].sort((a, b) => (b?.date || '').localeCompare(a?.date || ''))[0]?.date || null
    : null;
  if (recentDate) {
    attendance
      .filter((a) => a.date === recentDate && a.status === 'absent' && activeIds.has(a.student_id))
      .forEach((a) => {
        items.push({
          id: `abs-${a.id}`,
          type: 'Attendance',
          icon: Bell,
          tint: DANGER,
          text: `${studentName(a.student_id)} was absent on ${a.date}`,
          date: a.date,
          timestamp: a.date,
        });
      });
  }
  items.sort((a, b) => (b.timestamp || b.date || '').localeCompare(a.timestamp || a.date || ''));
  return items;
}

export function NotificationsView({ students, attendance, achievements, changeRequests = [], onOpenRequests = undefined }) {
  const [filter, setFilter] = React.useState('All');

  React.useEffect(() => {
    // Visiting the screen marks everything as seen (including items that
    // arrive while it's open — the next render picks them up as read).
    localStorage.setItem('ack-notifications-seen', String(Date.now()));
  }, []);

  const items = React.useMemo(
    () => computeNotifications(students, attendance, achievements, changeRequests),
    [students, attendance, achievements, changeRequests]
  );
  const filtered = filter === 'All' ? items : items.filter((i) => i.type === filter);

  return (
    <div className="p-4 sm:p-6 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto pb-24 sm:pb-6">
      <h1 className="text-xl font-extrabold mb-4" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
        Notifications
      </h1>
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {['All', 'Updates', 'Achievement', 'Attendance'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="px-3 py-1.5 rounded-full text-xs font-semibold shrink-0"
            style={filter === f ? { background: ROYAL, color: '#fff' } : { background: 'var(--ack-surface-2)', color: 'var(--ack-muted)' }}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {filtered.map((n) => {
          const clickable = n.type === 'Updates' && Boolean(onOpenRequests);
          const cardBody = (
            <Card className={`p-3.5 flex items-start gap-3 ${clickable ? 'hover:border-[#245477]/40 transition' : ''}`}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${n.tint}1A` }}>
                <n.icon size={16} color={n.tint} />
              </div>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-sm text-[var(--ack-text)]">{n.text}</p>
                <p className="text-[11px] text-[var(--ack-muted)] mt-0.5">
                  {n.date}
                  {clickable ? ' · Tap to review' : ''}
                </p>
              </div>
            </Card>
          );
          return clickable ? (
            <button key={n.id} type="button" onClick={onOpenRequests} className="w-full text-left">
              {cardBody}
            </button>
          ) : (
            <div key={n.id}>{cardBody}</div>
          );
        })}
        {filtered.length === 0 && (
          <p className="text-sm text-[var(--ack-muted)] py-10 text-center">
            Nothing here yet — notifications appear as parent updates, attendance, and achievements are logged.
          </p>
        )}
      </div>
    </div>
  );
}

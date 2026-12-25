import React from 'react';
import { Bell, Plus, Edit3, Trash2, X } from '../icons';
import { Card, ConfirmDialog, Field, Modal, PrimaryButton, inputCls } from '../components/ui';
import { ROYAL, GOLD, DANGER } from '../lib/theme';
import { getErrorMessage } from '../lib/errors';

export interface Announcement {
  id: string;
  title: string;
  body: string;
  pinned?: boolean;
  created_at?: string;
}

function formatShortDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function AnnouncementFormModal({
  existing = undefined,
  onClose,
  onSave,
}: {
  existing?: Announcement;
  onClose: () => void;
  onSave: (payload: { id?: string; title: string; body: string; pinned: boolean }) => Promise<unknown>;
}) {
  const [title, setTitle] = React.useState(existing?.title ?? '');
  const [body, setBody] = React.useState(existing?.body ?? '');
  const [pinned, setPinned] = React.useState(Boolean(existing?.pinned));
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  async function submit() {
    setError('');
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    if (!body.trim()) {
      setError('Message is required.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        ...(existing ? { id: existing.id } : {}),
        title: title.trim(),
        body: body.trim(),
        pinned,
      });
      onClose();
    } catch (e) {
      setError(getErrorMessage(e, 'Could not save announcement.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={existing ? 'Edit Announcement' : 'New Announcement'} onClose={onClose}>
      <Field label="Title">
        <input
          className={inputCls}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. No Friday practice this week"
          autoFocus
        />
      </Field>
      <Field label="Message">
        <textarea
          className={inputCls}
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Share important dates, venue changes, or grading details…"
          style={{ resize: 'vertical' }}
        />
      </Field>
      <label className="flex items-center gap-2 text-xs font-semibold mb-4 cursor-pointer" style={{ color: 'var(--ack-heading)' }}>
        <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="w-4 h-4 accent-[#245477]" />
        Pin to top of noticeboard
      </label>
      {error && (
        <p className="text-xs font-medium mb-3" style={{ color: DANGER }}>
          {error}
        </p>
      )}
      <PrimaryButton onClick={submit} disabled={saving} className="w-full">
        {saving ? 'Saving…' : existing ? 'Save Changes' : 'Post Announcement'}
      </PrimaryButton>
    </Modal>
  );
}

export function AnnouncementsCard({
  announcements,
  canManage = false,
  onAdd,
  onUpdate,
  onDelete,
  maxVisible = 3,
}: {
  announcements: Announcement[];
  canManage?: boolean;
  onAdd?: (payload: { title: string; body: string; pinned: boolean }) => Promise<unknown>;
  onUpdate?: (payload: { id: string; title: string; body: string; pinned: boolean }) => Promise<unknown>;
  onDelete?: (id: string) => Promise<unknown>;
  maxVisible?: number;
}) {
  const [showAll, setShowAll] = React.useState(false);
  const [showForm, setShowForm] = React.useState(false);
  const [editing, setEditing] = React.useState<Announcement | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<Announcement | null>(null);
  const [actionError, setActionError] = React.useState('');

  const sorted = React.useMemo(() => {
    return [...(announcements || [])].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
  }, [announcements]);

  const visible = showAll ? sorted : sorted.slice(0, maxVisible);

  // Hide completely for read-only users when there are no announcements.
  if (!canManage && sorted.length === 0) return null;

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-sm font-bold flex items-center gap-1.5" style={{ color: 'var(--ack-heading)' }}>
          <Bell size={14} color={ROYAL} /> Announcements
        </h2>
        {canManage && onAdd && (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full text-white transition active:scale-95"
            style={{ background: ROYAL }}
          >
            <Plus size={12} /> Post
          </button>
        )}
      </div>

      {actionError && (
        <div
          className="rounded-xl px-3 py-2 text-xs font-medium flex items-center justify-between gap-2 mb-3"
          style={{ background: `${DANGER}14`, color: DANGER, border: `1px solid ${DANGER}33` }}
        >
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError('')} aria-label="Dismiss error">
            <X size={13} />
          </button>
        </div>
      )}

      {sorted.length === 0 ? (
        <p className="text-xs text-[var(--ack-muted)] italic">
          No announcements yet. Post practice updates, grading dates, or tournament notices for parents and students.
        </p>
      ) : (
        <div className="divide-y divide-[var(--ack-border)]">
          {visible.map((item) => (
            <div key={item.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {item.pinned && (
                    <span
                      className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full"
                      style={{ background: `${GOLD}24`, color: 'var(--ack-heading)' }}
                    >
                      Pinned
                    </span>
                  )}
                  <p className="text-xs sm:text-sm font-bold leading-snug" style={{ color: 'var(--ack-heading)' }}>
                    {item.title}
                  </p>
                </div>
                <p className="text-xs text-[var(--ack-muted)] mt-0.5 leading-relaxed whitespace-pre-line">{item.body}</p>
                {item.created_at && <p className="text-[10px] text-[var(--ack-muted)] mt-1">{formatShortDate(item.created_at)}</p>}
              </div>
              {canManage && (onUpdate || onDelete) && (
                <div className="flex items-center gap-1 shrink-0">
                  {onUpdate && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(item);
                        setShowForm(true);
                      }}
                      aria-label={`Edit ${item.title}`}
                      className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg transition active:scale-95"
                      style={{ background: `${ROYAL}14`, color: ROYAL }}
                    >
                      <Edit3 size={12} />
                    </button>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(item)}
                      aria-label={`Delete ${item.title}`}
                      className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg transition active:scale-95"
                      style={{ background: `${DANGER}14`, color: DANGER }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {sorted.length > maxVisible && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="mt-2.5 text-[11px] font-bold hover:underline"
          style={{ color: ROYAL }}
        >
          {showAll ? 'Show less' : `Show all ${sorted.length} announcements`}
        </button>
      )}

      {showForm && (
        <AnnouncementFormModal
          existing={editing ?? undefined}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
          onSave={async (payload) => {
            if (editing && onUpdate) {
              await onUpdate({ ...payload, id: editing.id });
            } else if (onAdd) {
              await onAdd(payload);
            }
          }}
        />
      )}

      {confirmDelete && onDelete && (
        <ConfirmDialog
          title="Delete announcement?"
          message={`This removes "${confirmDelete.title}" for all users.`}
          confirmLabel="Delete"
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            setActionError('');
            try {
              await onDelete(confirmDelete.id);
            } catch (e) {
              setActionError(getErrorMessage(e, 'Could not delete announcement.'));
            } finally {
              setConfirmDelete(null);
            }
          }}
        />
      )}
    </Card>
  );
}

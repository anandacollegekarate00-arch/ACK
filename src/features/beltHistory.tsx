import React from 'react';
import { Award, Plus, Trash2, X } from '../icons';
import { BeltBadge, Card, ConfirmDialog, Field, Modal, PrimaryButton, inputCls } from '../components/ui';
import { BELTS, ROYAL, GOLD, DANGER } from '../lib/theme';
import { todayISO } from '../lib/dates';
import { getErrorMessage } from '../lib/errors';

export interface BeltPromotion {
  id: string;
  student_id: string;
  from_belt?: string | null;
  to_belt: string;
  promoted_at: string;
  notes?: string | null;
  created_at?: string;
}

function LogPromotionModal({
  studentId,
  currentBelt,
  onClose,
  onSave,
}: {
  studentId: string;
  currentBelt?: string | null;
  onClose: () => void;
  onSave: (payload: {
    student_id: string;
    from_belt: string | null;
    to_belt: string;
    promoted_at: string;
    notes: string | null;
  }) => Promise<unknown>;
}) {
  const [fromBelt, setFromBelt] = React.useState(currentBelt || '');
  const [toBelt, setToBelt] = React.useState(currentBelt || BELTS[0]);
  const [promotedAt, setPromotedAt] = React.useState(todayISO());
  const [notes, setNotes] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  async function submit() {
    setError('');
    if (!toBelt.trim()) {
      setError('Select the new belt rank.');
      return;
    }
    if (!promotedAt) {
      setError('Select the grading date.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        student_id: studentId,
        from_belt: fromBelt.trim() || null,
        to_belt: toBelt.trim(),
        promoted_at: promotedAt,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (e) {
      setError(getErrorMessage(e, 'Could not log belt promotion.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Log Belt Promotion" onClose={onClose}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
        <Field label="Previous Belt (optional)">
          <select className={inputCls} value={fromBelt} onChange={(e) => setFromBelt(e.target.value)}>
            <option value="">None / Initial</option>
            {BELTS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </Field>
        <Field label="New Belt">
          <select className={inputCls} value={toBelt} onChange={(e) => setToBelt(e.target.value)}>
            {BELTS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Grading Date">
        <input type="date" className={inputCls} value={promotedAt} onChange={(e) => setPromotedAt(e.target.value)} />
      </Field>
      <Field label="Notes (optional)">
        <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Passed with distinction" />
      </Field>
      {error && (
        <p className="text-xs font-medium mb-3" style={{ color: DANGER }}>
          {error}
        </p>
      )}
      <PrimaryButton onClick={submit} disabled={saving} className="w-full">
        {saving ? 'Saving…' : 'Save Promotion'}
      </PrimaryButton>
    </Modal>
  );
}

export function BeltHistoryCard({
  studentId,
  currentBelt,
  promotions,
  canManage = false,
  onAdd,
  onDelete,
}: {
  studentId: string;
  currentBelt?: string | null;
  promotions: BeltPromotion[];
  canManage?: boolean;
  onAdd?: (payload: {
    student_id: string;
    from_belt: string | null;
    to_belt: string;
    promoted_at: string;
    notes: string | null;
  }) => Promise<unknown>;
  onDelete?: (id: string) => Promise<unknown>;
}) {
  const [showAdd, setShowAdd] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState<BeltPromotion | null>(null);
  const [actionError, setActionError] = React.useState('');

  const items = React.useMemo(() => {
    return (promotions || [])
      .filter((p) => p?.student_id === studentId)
      .sort(
        (a, b) =>
          String(b.promoted_at || '').localeCompare(String(a.promoted_at || '')) ||
          String(b.created_at || '').localeCompare(String(a.created_at || ''))
      );
  }, [promotions, studentId]);

  if (!canManage && items.length === 0) return null;

  return (
    <Card className="p-4 mt-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-bold flex items-center gap-1.5" style={{ color: 'var(--ack-heading)' }}>
          <Award size={14} color={GOLD} /> Belt Grading History
        </h3>
        {canManage && onAdd && (
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full transition active:scale-95"
            style={{ background: `${ROYAL}14`, color: ROYAL }}
          >
            <Plus size={11} /> Log Grading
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

      {items.length === 0 ? (
        <p className="text-xs text-[var(--ack-muted)] italic">
          No belt grading records yet. Promotions are logged automatically when the student&apos;s belt is updated.
        </p>
      ) : (
        <div className="divide-y divide-[var(--ack-border)]">
          {items.map((p) => (
            <div key={p.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  {p.from_belt && (
                    <>
                      <span className="text-[11px] font-medium text-[var(--ack-muted)]">{p.from_belt}</span>
                      <span className="text-[10px] text-[var(--ack-muted)]">→</span>
                    </>
                  )}
                  <BeltBadge belt={p.to_belt} small />
                </div>
                <p className="text-[11px] text-[var(--ack-muted)] mt-1">
                  {p.promoted_at}
                  {p.notes ? ` · ${p.notes}` : ''}
                </p>
              </div>
              {canManage && onDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(p)}
                  aria-label={`Delete ${p.to_belt} grading entry`}
                  className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg shrink-0 transition active:scale-95"
                  style={{ background: `${DANGER}14`, color: DANGER }}
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {showAdd && onAdd && (
        <LogPromotionModal studentId={studentId} currentBelt={currentBelt} onClose={() => setShowAdd(false)} onSave={onAdd} />
      )}

      {confirmDelete && onDelete && (
        <ConfirmDialog
          title="Delete grading record?"
          message={`Remove the ${confirmDelete.to_belt} promotion entry from ${confirmDelete.promoted_at}?`}
          confirmLabel="Delete"
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            setActionError('');
            try {
              await onDelete(confirmDelete.id);
            } catch (e) {
              setActionError(getErrorMessage(e, 'Could not delete grading record.'));
            } finally {
              setConfirmDelete(null);
            }
          }}
        />
      )}
    </Card>
  );
}

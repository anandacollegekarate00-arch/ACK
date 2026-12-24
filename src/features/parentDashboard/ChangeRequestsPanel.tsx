import React from 'react';
import { Clock, Edit3, RefreshCw, AlertTriangle } from '../../icons';
import { Card, Field, Modal, PrimaryButton, inputCls } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { fieldLabelFor, getEditableFieldMeta, PARENT_EDITABLE_FIELDS, validateChangeRequestInput } from '../../lib/changeRequests';
import { DANGER, ROYAL, SUCCESS, WARNING } from '../../lib/theme';
import { ParentChangeField, ParentChangeRequest, Student } from '../../types';

interface ChangeRequestsPanelProps {
  student: Student;
  onSubmitChange: (
    studentId: string,
    fieldName: ParentChangeField,
    newValue: string
  ) => Promise<{
    success?: boolean;
    applied_immediately?: boolean;
    requires_approval?: boolean;
    message?: string;
  }>;
  onGetMyRequests: () => Promise<ParentChangeRequest[]>;
}

const STATUS_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  pending: { bg: `${WARNING}18`, color: WARNING, label: 'Pending' },
  approved: { bg: `${SUCCESS}18`, color: SUCCESS, label: 'Approved' },
  rejected: { bg: `${DANGER}18`, color: DANGER, label: 'Rejected' },
};

export function ChangeRequestsPanel({ student, onSubmitChange, onGetMyRequests }: ChangeRequestsPanelProps) {
  const [requests, setRequests] = React.useState<ParentChangeRequest[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState('');
  const [showModal, setShowModal] = React.useState(false);
  const { showToast, ToastComponent } = useToast();

  const loadRequests = React.useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await onGetMyRequests();
      setRequests((data || []).filter((r) => r.student_id === student.id));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Change requests are currently unavailable.');
    } finally {
      setLoading(false);
    }
  }, [onGetMyRequests, student.id]);

  React.useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  return (
    <div className="px-4 sm:px-6 max-w-2xl lg:max-w-5xl xl:max-w-6xl mx-auto pb-8">
      {ToastComponent}
      <Card className="p-4">
        <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
          <div>
            <h2 className="text-sm font-bold" style={{ color: 'var(--ack-heading)' }}>
              Update Requests
            </h2>
            <p className="text-[11px] text-[var(--ack-muted)]">
              Contact &amp; grade updates apply right away. Identity fields go to staff for approval.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadRequests}
              className="p-2 rounded-lg"
              style={{ background: 'var(--ack-surface-2)', color: 'var(--ack-muted)' }}
              aria-label="Refresh update requests"
            >
              <RefreshCw size={13} />
            </button>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white"
              style={{ background: ROYAL }}
            >
              <Edit3 size={12} /> Request Update
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-[var(--ack-muted)] py-3">Loading update requests…</p>
        ) : loadError ? (
          <div className="flex items-start gap-2 rounded-xl p-3" style={{ background: 'var(--ack-surface-2)' }}>
            <AlertTriangle size={14} color={WARNING} className="shrink-0 mt-0.5" />
            <p className="text-xs text-[var(--ack-muted)]">{loadError}</p>
          </div>
        ) : requests.length === 0 ? (
          <p className="text-xs text-[var(--ack-muted)] py-2">No update requests submitted for this student yet.</p>
        ) : (
          <div className="space-y-2">
            {requests.map((req) => {
              const st = STATUS_STYLE[req.status] ?? STATUS_STYLE.pending;
              return (
                <div key={req.id} className="rounded-xl p-3" style={{ background: 'var(--ack-surface-2)' }}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold" style={{ color: 'var(--ack-heading)' }}>
                        {fieldLabelFor(req.field_name)}
                      </p>
                      <p className="text-[11px] text-[var(--ack-muted)] break-words mt-0.5">
                        {req.old_value ? `${req.old_value} → ` : ''}
                        <span className="font-semibold" style={{ color: 'var(--ack-text)' }}>
                          {req.new_value}
                        </span>
                      </p>
                    </div>
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                      style={{ background: st.bg, color: st.color }}
                    >
                      {st.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-[var(--ack-muted)] mt-1.5">
                    <Clock size={10} />
                    <span>{new Date(req.submitted_at).toLocaleDateString()}</span>
                    {req.reviewer_notes && <span>· Note: {req.reviewer_notes}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {showModal && (
        <RequestChildUpdateModal
          student={student}
          onClose={() => setShowModal(false)}
          onSubmit={async (fieldName, newValue) => {
            const res = await onSubmitChange(student.id, fieldName, newValue);
            showToast(res?.message || (res?.applied_immediately ? 'Information updated' : 'Change request submitted'));
            await loadRequests();
            setShowModal(false);
          }}
        />
      )}
    </div>
  );
}

function RequestChildUpdateModal({
  student,
  onClose,
  onSubmit,
}: {
  student: Student;
  onClose: () => void;
  onSubmit: (fieldName: ParentChangeField, newValue: string) => Promise<void>;
}) {
  const [fieldName, setFieldName] = React.useState<ParentChangeField>('guardian_phone');
  const currentValue = String((student as Record<string, unknown>)[fieldName] ?? '');
  const [newValue, setNewValue] = React.useState(currentValue);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    setNewValue(String((student as Record<string, unknown>)[fieldName] ?? ''));
    setError('');
  }, [fieldName, student]);

  const meta = getEditableFieldMeta(fieldName);

  async function handleSubmit() {
    const validationError = validateChangeRequestInput(fieldName, newValue, currentValue);
    if (validationError) {
      setError(validationError);
      return;
    }

    setBusy(true);
    setError('');
    try {
      await onSubmit(fieldName, newValue.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not submit update.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Request Student Info Update" onClose={onClose}>
      <Field label="Field to update">
        <select className={inputCls} value={fieldName} onChange={(e) => setFieldName(e.target.value as ParentChangeField)}>
          {PARENT_EDITABLE_FIELDS.map((f) => (
            <option key={f.key} value={f.key}>
              {f.label} {f.requiresApproval ? '(requires staff approval)' : '(updates immediately)'}
            </option>
          ))}
        </select>
      </Field>

      <div className="rounded-xl p-3 mb-3 text-xs" style={{ background: 'var(--ack-surface-2)' }}>
        <p className="text-[var(--ack-muted)]">Current value</p>
        <p className="font-semibold mt-0.5 break-words" style={{ color: 'var(--ack-heading)' }}>
          {currentValue || '— not set —'}
        </p>
      </div>

      <Field label="New value">
        {meta?.inputType === 'textarea' ? (
          <textarea rows={3} className={inputCls} value={newValue} onChange={(e) => setNewValue(e.target.value)} />
        ) : (
          <input
            type={meta?.inputType ?? 'text'}
            className={inputCls}
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder={meta?.placeholder}
          />
        )}
      </Field>

      {meta?.requiresApproval && (
        <p className="text-[11px] text-[var(--ack-muted)] mb-3">
          Changes to identity fields stay pending until a coach or admin reviews and approves them.
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-600 mb-3">
          {error}
        </p>
      )}

      <PrimaryButton onClick={handleSubmit} disabled={busy} className="w-full">
        {busy ? 'Submitting…' : meta?.requiresApproval ? 'Submit Request' : 'Save Update'}
      </PrimaryButton>
    </Modal>
  );
}

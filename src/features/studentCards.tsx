import React from 'react';
import { Card, PrimaryButton } from '../components/ui';
import {
  buildCardPdfFilename,
  createStudentCardSheetsPdf,
  createStudentCardsPdf,
  getStudentCardIssue,
  MAX_STUDENT_CARD_BATCH_SIZE,
  renderStudentCardFront,
  StudentCardRecord,
} from '../lib/studentCards';

type StudentSummary = {
  id: string;
  full_name?: string | null;
  name?: string | null;
  grade?: string | null;
  admission_id?: string | null;
};

export { MAX_STUDENT_CARD_BATCH_SIZE };

export function toStudentCardRecord(student: StudentSummary): StudentCardRecord {
  return {
    studentId: student.id,
    fullName: student.full_name?.trim() || student.name?.trim() || '',
    grade: student.grade,
    admissionId: student.admission_id || '',
  };
}

async function downloadPdf(bytes: Uint8Array, filename: string) {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function StudentCardPanel({ student }: { student: StudentSummary }) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [showPreview, setShowPreview] = React.useState(false);
  const [previewUrl, setPreviewUrl] = React.useState('');
  const [previewLoading, setPreviewLoading] = React.useState(false);

  const record = React.useMemo(() => toStudentCardRecord(student), [student]);
  const issue = React.useMemo(() => getStudentCardIssue(record), [record]);

  React.useEffect(() => {
    if (!showPreview || issue) {
      setPreviewUrl('');
      setPreviewLoading(false);
      return;
    }

    let active = true;
    let objectUrl = '';
    setPreviewLoading(true);
    setError('');

    renderStudentCardFront(record)
      .then((bytes) => {
        if (!active) return;
        const copy = new Uint8Array(bytes.byteLength);
        copy.set(bytes);
        objectUrl = URL.createObjectURL(new Blob([copy], { type: 'image/png' }));
        setPreviewUrl(objectUrl);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not render card preview.');
      })
      .finally(() => {
        if (active) setPreviewLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [issue, record, showPreview]);

  async function downloadCard() {
    if (busy || issue) return;
    setBusy(true);
    setError('');
    try {
      const bytes = await createStudentCardsPdf([record]);
      await downloadPdf(bytes, buildCardPdfFilename(record.admissionId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The card could not be created. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-4 mb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold" style={{ color: 'var(--ack-heading)' }}>
            Student ID card
          </h2>
          <p className="text-xs text-[var(--ack-muted)] mt-1">
            Download a front-only printable CR80 PDF. Its vector QR encodes the same ID used for attendance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!!issue}
            onClick={() => setShowPreview((open) => !open)}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-[var(--ack-border)] text-[var(--ack-text)] disabled:opacity-50"
          >
            {showPreview ? 'Hide preview' : 'Preview card'}
          </button>
          <PrimaryButton onClick={downloadCard} disabled={busy || !!issue}>
            {busy ? 'Preparing…' : 'Download PDF'}
          </PrimaryButton>
        </div>
      </div>

      {issue && (
        <p role="alert" className="text-xs text-red-600 mt-3">
          {issue}
        </p>
      )}
      {!issue && error && (
        <p role="alert" className="text-xs text-red-600 mt-3">
          {error}
        </p>
      )}

      {showPreview && !issue && (
        <div className="mt-4 pt-4 border-t border-[var(--ack-border)] flex flex-col items-center">
          {previewLoading ? (
            <p role="status" className="text-xs text-[var(--ack-muted)] py-6">
              Rendering card preview…
            </p>
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt={`Student ID card preview for ${record.fullName}`}
              className="w-full max-w-[420px] h-auto rounded-xl shadow-md border border-[var(--ack-border)]"
            />
          ) : null}
        </div>
      )}
    </Card>
  );
}

export function StudentCardsBatchPanel({ students }: { students: StudentSummary[] }) {
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState('');
  const [isError, setIsError] = React.useState(false);

  const records = React.useMemo(() => students.map(toStudentCardRecord), [students]);
  const invalidStudent = React.useMemo(() => {
    for (const record of records) {
      const issue = getStudentCardIssue(record);
      if (issue) return { name: record.fullName || 'A selected student', issue };
    }
    return null;
  }, [records]);

  async function downloadCards() {
    if (busy || students.length === 0 || students.length > MAX_STUDENT_CARD_BATCH_SIZE || invalidStudent) return;
    setBusy(true);
    setIsError(false);
    setFeedback(`Preparing card 1 of ${students.length}…`);
    try {
      const bytes = await createStudentCardSheetsPdf(records, {
        onProgress: (completed, total) => {
          setFeedback(completed < total ? `Preparing card ${completed + 1} of ${total}…` : `Building A4 print sheets…`);
        },
      });
      await downloadPdf(bytes, `ack-student-cards-${new Date().toISOString().slice(0, 10)}.pdf`);
      setFeedback(`Downloaded print sheets for ${students.length} student${students.length === 1 ? '' : 's'}.`);
    } catch (err) {
      setIsError(true);
      setFeedback(err instanceof Error ? err.message : 'The print sheets could not be created. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (students.length === 0 || students.length > MAX_STUDENT_CARD_BATCH_SIZE) {
    return (
      <p role="alert" className="text-xs text-red-600 mt-3">
        Select between 1 and {MAX_STUDENT_CARD_BATCH_SIZE} students for a card batch.
      </p>
    );
  }

  return (
    <Card className="p-4 mt-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold" style={{ color: 'var(--ack-heading)' }}>
            Selected student cards
          </h2>
          <p className="text-xs text-[var(--ack-muted)] mt-1">
            Download single-sided A4 sheets with non-overlapping crop marks and a print-at-100% guide.
          </p>
        </div>
        <PrimaryButton onClick={downloadCards} disabled={busy || !!invalidStudent}>
          {busy ? 'Preparing…' : `Download ${students.length} card${students.length === 1 ? '' : 's'}`}
        </PrimaryButton>
      </div>
      {invalidStudent && (
        <p role="alert" className="text-xs text-red-600 mt-3">
          {invalidStudent.name}: {invalidStudent.issue}
        </p>
      )}
      {!invalidStudent && feedback && (
        <p
          role={isError ? 'alert' : 'status'}
          aria-live="polite"
          className={`text-xs mt-3 ${isError ? 'text-red-600' : 'text-[var(--ack-muted)]'}`}
        >
          {feedback}
        </p>
      )}
    </Card>
  );
}

import { QR_MAX_BYTES } from './qr';

export const MAX_STUDENT_CARD_BATCH_SIZE = 25;

export interface StudentCardRecord {
  /** Internal identifier used only to reject duplicate selections; never printed or encoded. */
  studentId: string;
  fullName: string;
  grade?: string | null;
  admissionId: string;
}

const utf8Encoder = new TextEncoder();

export function cleanCardText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  let printable = '';
  for (const character of value.normalize('NFC')) {
    const codePoint = character.codePointAt(0) ?? 0;
    printable += codePoint <= 0x1f || (codePoint >= 0x7f && codePoint <= 0x9f) ? ' ' : character;
  }
  return printable.replace(/\s+/gu, ' ').trim().slice(0, maxLength);
}

export function utf8ByteLength(value: string): number {
  return utf8Encoder.encode(value).byteLength;
}

/**
 * Pure validation helper safe to import from roster UI without pulling pdf-lib
 * into the main bundle. Returns a user-facing reason when a student cannot be
 * rendered as a valid Attendance QR card, or null when eligible.
 */
export function getStudentCardIssue(record: Partial<StudentCardRecord>): string | null {
  const studentId = cleanCardText(record.studentId, 80);
  if (!studentId) return 'Student card is missing its internal student reference.';

  const fullName = cleanCardText(record.fullName, 100);
  if (!fullName) return 'Student card is missing the student name.';

  const admissionId = cleanCardText(record.admissionId, 128);
  if (!admissionId) return 'Student card is missing the attendance ID.';

  if (utf8ByteLength(admissionId) > QR_MAX_BYTES) {
    return `Attendance ID exceeds the ${QR_MAX_BYTES}-byte QR limit.`;
  }

  return null;
}

export function buildCardPdfFilename(admissionId?: string | null): string {
  const cleaned = cleanCardText(admissionId, 48)
    .replace(/[<>:"/\\|?*\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `ack-student-id-${cleaned || 'card'}.pdf`;
}

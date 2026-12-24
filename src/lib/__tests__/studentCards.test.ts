import { describe, expect, it } from 'vitest';
import jsQR from 'jsqr';
import { PDFDocument } from 'pdf-lib';
import {
  A4_GAP_MM,
  A4_LANDSCAPE,
  buildAttendanceQrMatrix,
  buildAttendanceQrValue,
  buildCardPdfFilename,
  computeSheetLayout,
  CR80_PAGE,
  createStudentCardSheetsPdf,
  createStudentCardsPdf,
  CUT_MARK_LENGTH_MM,
  CUT_MARK_OFFSET_MM,
  getQrPlacementPt,
  getStudentCardIssue,
  normalizeStudentCardRecord,
  StudentCardRecord,
} from '../studentCards';
import { generateQrMatrix, QR_MAX_BYTES } from '../qr';
import { MAX_STUDENT_CARD_BATCH_SIZE } from '../studentCardLimits';

const card: StudentCardRecord = {
  studentId: 'internal-student-id',
  fullName: 'Kamal Perera',
  grade: 'Grade 8',
  admissionId: 'ACK-2026-001',
};
const onePixelPng = new Uint8Array(
  Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/z9sAAAAASUVORK5CYII=', 'base64')
);

describe('student card validation and helpers', () => {
  it('uses the existing attendance QR value without encoding another identifier', () => {
    expect(buildAttendanceQrValue(card)).toBe('ACK-2026-001');
    expect(buildAttendanceQrValue({ admissionId: '  ACK-2026-002  ' })).toBe('ACK-2026-002');
    expect(() => buildAttendanceQrValue({ admissionId: '  ' })).toThrow('attendance ID');
  });

  it('validates missing fields and exact UTF-8 QR byte capacity boundaries', () => {
    expect(getStudentCardIssue(card)).toBeNull();
    expect(getStudentCardIssue({ ...card, studentId: ' ' })).toMatch(/internal student reference/i);
    expect(getStudentCardIssue({ ...card, fullName: '' })).toMatch(/student name/i);
    expect(getStudentCardIssue({ ...card, admissionId: '' })).toMatch(/attendance ID/i);

    const exact25Bytes = 'A'.repeat(QR_MAX_BYTES);
    const over25Bytes = 'A'.repeat(QR_MAX_BYTES + 1);
    expect(getStudentCardIssue({ ...card, admissionId: exact25Bytes })).toBeNull();
    expect(getStudentCardIssue({ ...card, admissionId: over25Bytes })).toMatch(/25-byte QR limit/);

    // Sinhala characters take 3 UTF-8 bytes each: 9 chars = 27 bytes > 25 bytes.
    expect(getStudentCardIssue({ ...card, admissionId: 'ක'.repeat(9) })).toMatch(/25-byte QR limit/);
    expect(getStudentCardIssue({ ...card, admissionId: 'ක'.repeat(8) })).toBeNull();
  });

  it('sanitizes downloaded PDF filenames safely', () => {
    expect(buildCardPdfFilename('ACK-2026-001')).toBe('ack-student-id-ACK-2026-001.pdf');
    expect(buildCardPdfFilename('ACK/2026:001 *test?')).toBe('ack-student-id-ACK-2026-001-test.pdf');
    expect(buildCardPdfFilename('   ')).toBe('ack-student-id-card.pdf');
    expect(buildCardPdfFilename(null)).toBe('ack-student-id-card.pdf');
  });

  it('generates the identical QR matrix as the on-screen attendance code', () => {
    expect(buildAttendanceQrMatrix(card)).toEqual(generateQrMatrix(card.admissionId));
  });

  it('rejects attendance IDs too long for the existing QR format instead of truncating them', () => {
    const longId = 'ACK-2026-'.padEnd(30, '1');
    expect(() => generateQrMatrix(longId)).toThrow(/QR.*capacity/i);
    expect(() => buildAttendanceQrMatrix({ admissionId: longId })).toThrow(/25-byte QR limit/i);
  });

  it('produces a QR code readable by the Attendance scanner decoder', () => {
    const matrix = buildAttendanceQrMatrix(card);
    const quietZone = 4;
    const modulePixels = 8;
    const width = (matrix.length + quietZone * 2) * modulePixels;
    const pixels = new Uint8ClampedArray(width * width * 4).fill(255);

    matrix.forEach((row, rowIndex) => {
      row.forEach((module, columnIndex) => {
        if (!module) return;
        for (let y = 0; y < modulePixels; y += 1) {
          for (let x = 0; x < modulePixels; x += 1) {
            const pixel = (((rowIndex + quietZone) * modulePixels + y) * width + (columnIndex + quietZone) * modulePixels + x) * 4;
            pixels[pixel] = 0;
            pixels[pixel + 1] = 0;
            pixels[pixel + 2] = 0;
          }
        }
      });
    });

    expect(jsQR(pixels, width, width)?.data).toBe(card.admissionId);
  });

  it('normalizes printable data and requires the attendance ID', () => {
    expect(normalizeStudentCardRecord({ ...card, fullName: '  Kamal\n Perera\u0000' })).toEqual({
      ...card,
      fullName: 'Kamal Perera',
    });
    expect(() => normalizeStudentCardRecord({ ...card, admissionId: '' })).toThrow('attendance ID');
  });
});

describe('student card layout invariants', () => {
  it('keeps A4 margins spacious and prevents adjacent cut marks from overlapping', () => {
    const layout = computeSheetLayout(9);
    const marginXMm = (layout.marginXPt * 25.4) / 72;
    const marginYMm = (layout.marginYPt * 25.4) / 72;
    expect(marginXMm).toBeGreaterThanOrEqual(10);
    expect(marginYMm).toBeGreaterThanOrEqual(10);
    expect((CUT_MARK_OFFSET_MM + CUT_MARK_LENGTH_MM) * 2).toBeLessThan(A4_GAP_MM);
  });

  it('places the vector QR strictly inside the CR80 card bounds', () => {
    const box = getQrPlacementPt(0, 0, CR80_PAGE.width, CR80_PAGE.height);
    expect(box.x).toBeGreaterThan(0);
    expect(box.y).toBeGreaterThan(0);
    expect(box.x + box.width).toBeLessThan(CR80_PAGE.width);
    expect(box.y + box.height).toBeLessThan(CR80_PAGE.height);
    expect(box.width).toBeCloseTo(box.height, 0);
  });
});

describe('student card PDF output', () => {
  it('creates one front-only CR80 PDF page per student with metadata and vector QR', async () => {
    const qrValues: string[] = [];
    const progress: [number, number][] = [];
    const bytes = await createStudentCardsPdf([card], {
      renderFront: async (record, opts) => {
        expect(opts?.includeQr).toBe(false);
        qrValues.push(buildAttendanceQrValue(record));
        return onePixelPng;
      },
      onProgress: (done, total) => progress.push([done, total]),
    });
    const pdf = await PDFDocument.load(bytes);
    const pages = pdf.getPages();

    expect(qrValues).toEqual(['ACK-2026-001']);
    expect(progress).toEqual([[1, 1]]);
    expect(pdf.getTitle()).toBe('ACK Student ID — ACK-2026-001');
    expect(pdf.getCreator()).toBe('Ananda College Karate');
    expect(pages).toHaveLength(1);
    expect(pages[0].getWidth()).toBeCloseTo(CR80_PAGE.width, 5);
    expect(pages[0].getHeight()).toBeCloseTo(CR80_PAGE.height, 5);
    // Vector QR rectangles should significantly exceed a bare 1x1 PNG draw payload.
    expect(bytes.byteLength).toBeGreaterThan(2000);
  });

  it.each([
    [1, 1],
    [9, 1],
    [10, 2],
    [25, 3],
  ])('paginates %i selected cards across %i A4 landscape sheet(s)', async (count, expectedSheets) => {
    const records = Array.from({ length: count }, (_, index) => ({
      ...card,
      studentId: `student-${index}`,
      admissionId: `ACK-2026-${String(index + 1).padStart(3, '0')}`,
    }));
    const progress: [number, number][] = [];
    const bytes = await createStudentCardSheetsPdf(records, {
      renderFront: async () => onePixelPng,
      onProgress: (done, total) => progress.push([done, total]),
    });
    const pdf = await PDFDocument.load(bytes);

    expect(pdf.getPages()).toHaveLength(expectedSheets);
    expect(progress).toHaveLength(count);
    expect(progress[count - 1]).toEqual([count, count]);
    expect(pdf.getTitle()).toBe(`ACK Student ID Print Sheets (${count})`);
    for (const page of pdf.getPages()) {
      expect(page.getWidth()).toBeCloseTo(A4_LANDSCAPE.width, 5);
      expect(page.getHeight()).toBeCloseTo(A4_LANDSCAPE.height, 5);
    }
  });

  it('rejects empty, oversized, duplicate, and unrenderable batches', async () => {
    const options = { renderFront: async () => onePixelPng };
    await expect(createStudentCardsPdf([], options)).rejects.toThrow('at least one');
    await expect(
      createStudentCardsPdf(
        Array.from({ length: MAX_STUDENT_CARD_BATCH_SIZE + 1 }, (_, index) => ({
          ...card,
          studentId: `student-${index}`,
        })),
        options
      )
    ).rejects.toThrow(String(MAX_STUDENT_CARD_BATCH_SIZE));
    await expect(createStudentCardsPdf([card, card], options)).rejects.toThrow('selected more than once');
    await expect(createStudentCardsPdf([card], { renderFront: async () => new Uint8Array() })).rejects.toThrow('Could not render');
  });
});

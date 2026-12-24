import { PDFDocument, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import { generateQrMatrix, QR_MAX_BYTES } from './qr';
import {
  buildCardPdfFilename,
  cleanCardText,
  getStudentCardIssue,
  MAX_STUDENT_CARD_BATCH_SIZE,
  StudentCardRecord,
  utf8ByteLength,
} from './studentCardLimits';

export { buildCardPdfFilename, getStudentCardIssue, MAX_STUDENT_CARD_BATCH_SIZE };
export type { StudentCardRecord };

const MM_TO_PT = 72 / 25.4;
const DPI = 300;
const MM_TO_PX = DPI / 25.4;

export const CR80_PAGE = Object.freeze({
  width: 85.6 * MM_TO_PT,
  height: 53.98 * MM_TO_PT,
});

export const A4_LANDSCAPE = Object.freeze({
  width: 297 * MM_TO_PT,
  height: 210 * MM_TO_PT,
});

export const SHEET_COLUMNS = 3;
export const SHEET_ROWS = 3;
export const CARDS_PER_SHEET = SHEET_COLUMNS * SHEET_ROWS;
export const A4_MARGIN_MM = 6;
export const A4_GAP_MM = 5;
export const CUT_MARK_OFFSET_MM = 0.8;
export const CUT_MARK_LENGTH_MM = 1.5;

const A4_MARGIN = A4_MARGIN_MM * MM_TO_PT;
const A4_GAP = A4_GAP_MM * MM_TO_PT;
const CUT_MARK_OFFSET = CUT_MARK_OFFSET_MM * MM_TO_PT;
const CUT_MARK_LENGTH = CUT_MARK_LENGTH_MM * MM_TO_PT;

const ART_WIDTH = Math.round(85.6 * MM_TO_PX); // 1011 px @ 300 DPI
const ART_HEIGHT = Math.round(53.98 * MM_TO_PX); // 638 px @ 300 DPI

// Shared QR box geometry so vector PDF QR and raster preview QR align identically.
const QR_BOX_MM = 27.5;
const QR_SIZE_PX = Math.round(QR_BOX_MM * MM_TO_PX); // 325 px
const QR_X_PX = ART_WIDTH - 48 - QR_SIZE_PX; // 638 px
const QR_Y_PX = 224; // bottom of QR at 549 px; label at 581 px; gold bar at 626 px
const QR_QUIET_ZONE = 4;

const HEADER_LOGO_SRC = '/logos/crest.png';
const HEADER_BAND_HEIGHT = 192;
const FONT_WAIT_TIMEOUT_MS = 1500;

const COLORS = {
  navy: '#0B1F3A',
  gold: '#D4AF37',
  white: '#FFFFFF',
  black: '#000000',
  ink: '#1A2432',
  muted: '#5A6978',
  paper: '#FBFAF7',
  divider: '#E6DED0',
  subtitle: '#D8E1EC',
};

export interface RenderFrontOptions {
  /** Set false when PDF export overlays crisp vector QR rectangles directly. */
  includeQr?: boolean;
}

export type StudentCardRenderer = (card: StudentCardRecord, options?: RenderFrontOptions) => Promise<Uint8Array>;

export interface CardPdfOptions {
  renderFront?: StudentCardRenderer;
  /** Draw the QR code directly as crisp PDF vector rectangles (default true). */
  vectorQr?: boolean;
  /** Progress notification fired after each card is rendered. */
  onProgress?: (completed: number, total: number) => void;
}

let cachedLogoPromise: Promise<HTMLImageElement> | null = null;

export function clearCardAssetCache() {
  cachedLogoPromise = null;
}

export function normalizeStudentCardRecord(record: StudentCardRecord): StudentCardRecord {
  const issue = getStudentCardIssue(record);
  if (issue) throw new Error(issue);

  return {
    studentId: cleanCardText(record.studentId, 80),
    fullName: cleanCardText(record.fullName, 100),
    grade: cleanCardText(record.grade, 40),
    admissionId: cleanCardText(record.admissionId, QR_MAX_BYTES),
  };
}

/** The card deliberately uses the same plain admission ID as the Attendance QR shown in the app. */
export function buildAttendanceQrValue(card: Pick<StudentCardRecord, 'admissionId'>): string {
  const admissionId = cleanCardText(card.admissionId, 128);
  if (!admissionId) throw new Error('Student card is missing the attendance ID.');
  if (utf8ByteLength(admissionId) > QR_MAX_BYTES) {
    throw new Error(`Attendance ID exceeds the ${QR_MAX_BYTES}-byte QR limit.`);
  }
  return admissionId;
}

export function buildAttendanceQrMatrix(card: Pick<StudentCardRecord, 'admissionId'>) {
  return generateQrMatrix(buildAttendanceQrValue(card));
}

export function computeSheetLayout(count: number) {
  const maxWidth = A4_LANDSCAPE.width - A4_MARGIN * 2;
  const maxHeight = A4_LANDSCAPE.height - A4_MARGIN * 2;
  const cardWidth = CR80_PAGE.width;
  const cardHeight = CR80_PAGE.height;
  const occupiedWidth = SHEET_COLUMNS * cardWidth + (SHEET_COLUMNS - 1) * A4_GAP;
  const occupiedHeight = SHEET_ROWS * cardHeight + (SHEET_ROWS - 1) * A4_GAP;

  if (occupiedWidth > maxWidth || occupiedHeight > maxHeight) {
    throw new Error('CR80 cards do not fit the configured A4 print sheet.');
  }

  const rows = Math.ceil(Math.min(count, CARDS_PER_SHEET) / SHEET_COLUMNS);
  const usedHeight = rows * cardHeight + (rows - 1) * A4_GAP;
  return {
    cardWidth,
    cardHeight,
    startX: (A4_LANDSCAPE.width - occupiedWidth) / 2,
    startY: (A4_LANDSCAPE.height - usedHeight) / 2,
    marginXPt: (A4_LANDSCAPE.width - occupiedWidth) / 2,
    marginYPt: (A4_LANDSCAPE.height - occupiedHeight) / 2,
  };
}

export function getQrPlacementPt(cardX: number, cardY: number, cardWidth: number, cardHeight: number) {
  const scaleX = cardWidth / ART_WIDTH;
  const scaleY = cardHeight / ART_HEIGHT;
  return {
    x: cardX + QR_X_PX * scaleX,
    y: cardY + (ART_HEIGHT - QR_Y_PX - QR_SIZE_PX) * scaleY,
    width: QR_SIZE_PX * scaleX,
    height: QR_SIZE_PX * scaleY,
  };
}

function setPdfMetadata(pdf: PDFDocument, title: string, count: number) {
  pdf.setTitle(title);
  pdf.setSubject(`${count} printable front-only CR80 student ID card${count === 1 ? '' : 's'} (Attendance QR)`);
  pdf.setCreator('Ananda College Karate');
  pdf.setProducer('Ananda College Karate');
}

export async function createStudentCardsPdf(records: StudentCardRecord[], options: CardPdfOptions = {}): Promise<Uint8Array> {
  const normalized = normalizeBatch(records);
  const renderFront = options.renderFront ?? renderStudentCardFront;
  const useVectorQr = options.vectorQr ?? true;
  const pdf = await PDFDocument.create();
  setPdfMetadata(
    pdf,
    normalized.length === 1 ? `ACK Student ID — ${normalized[0].admissionId}` : `ACK Student IDs (${normalized.length})`,
    normalized.length
  );

  for (let index = 0; index < normalized.length; index += 1) {
    const record = normalized[index];
    const image = await renderPng(pdf, renderFront, record, { includeQr: !useVectorQr });
    const page = pdf.addPage([CR80_PAGE.width, CR80_PAGE.height]);
    page.drawImage(image, { x: 0, y: 0, width: CR80_PAGE.width, height: CR80_PAGE.height });
    if (useVectorQr) {
      drawVectorAttendanceQr(page, record, 0, 0, CR80_PAGE.width, CR80_PAGE.height);
    }
    options.onProgress?.(index + 1, normalized.length);
  }

  return pdf.save();
}

/** Create single-sided A4 sheets with the card fronts arranged for cutting. */
export async function createStudentCardSheetsPdf(records: StudentCardRecord[], options: CardPdfOptions = {}): Promise<Uint8Array> {
  const normalized = normalizeBatch(records);
  const renderFront = options.renderFront ?? renderStudentCardFront;
  const useVectorQr = options.vectorQr ?? true;
  const pdf = await PDFDocument.create();
  setPdfMetadata(pdf, `ACK Student ID Print Sheets (${normalized.length})`, normalized.length);
  const footerFont = await pdf.embedFont(StandardFonts.Helvetica);

  const images: Awaited<ReturnType<typeof pdf.embedPng>>[] = [];
  for (let index = 0; index < normalized.length; index += 1) {
    images.push(await renderPng(pdf, renderFront, normalized[index], { includeQr: !useVectorQr }));
    options.onProgress?.(index + 1, normalized.length);
  }

  const totalSheets = Math.ceil(normalized.length / CARDS_PER_SHEET);
  for (let sheet = 0; sheet < totalSheets; sheet += 1) {
    const page = pdf.addPage([A4_LANDSCAPE.width, A4_LANDSCAPE.height]);
    const firstIndex = sheet * CARDS_PER_SHEET;
    const count = Math.min(CARDS_PER_SHEET, normalized.length - firstIndex);
    const { cardWidth, cardHeight, startX, startY } = computeSheetLayout(count);

    for (let index = 0; index < count; index += 1) {
      const sheetIndex = firstIndex + index;
      const column = index % SHEET_COLUMNS;
      const row = Math.floor(index / SHEET_COLUMNS);
      const x = startX + column * (cardWidth + A4_GAP);
      const top = startY + row * (cardHeight + A4_GAP);
      const y = A4_LANDSCAPE.height - top - cardHeight;

      page.drawImage(images[sheetIndex], { x, y, width: cardWidth, height: cardHeight });
      if (useVectorQr) {
        drawVectorAttendanceQr(page, normalized[sheetIndex], x, y, cardWidth, cardHeight);
      }
      drawCutMarks(page, x, y, cardWidth, cardHeight);
    }

    const note = `Ananda College Karate · Print at 100% / Actual Size (do not scale to fit) · CR80 85.6 × 54 mm · Sheet ${sheet + 1} of ${totalSheets}`;
    const fontSize = 7;
    const textWidth = footerFont.widthOfTextAtSize(note, fontSize);
    page.drawText(note, {
      x: (A4_LANDSCAPE.width - textWidth) / 2,
      y: 7 * MM_TO_PT,
      size: fontSize,
      font: footerFont,
      color: rgb(0.38, 0.42, 0.47),
    });
  }

  return pdf.save();
}

function normalizeBatch(records: StudentCardRecord[]): StudentCardRecord[] {
  if (!Array.isArray(records) || records.length === 0) throw new Error('Select at least one student card.');
  if (records.length > MAX_STUDENT_CARD_BATCH_SIZE) {
    throw new Error(`Export no more than ${MAX_STUDENT_CARD_BATCH_SIZE} student cards at a time.`);
  }

  const normalized = records.map(normalizeStudentCardRecord);
  const uniqueStudentIds = new Set(normalized.map((record) => record.studentId));
  if (uniqueStudentIds.size !== normalized.length) throw new Error('A student was selected more than once.');
  return normalized;
}

async function renderPng(pdf: PDFDocument, renderFront: StudentCardRenderer, record: StudentCardRecord, options: RenderFrontOptions) {
  const pngBytes = await renderFront(record, options);
  if (!(pngBytes instanceof Uint8Array) || pngBytes.byteLength === 0) {
    throw new Error(`Could not render ${record.fullName}'s card.`);
  }
  return pdf.embedPng(pngBytes);
}

function drawVectorAttendanceQr(
  page: PDFPage,
  card: StudentCardRecord,
  cardX: number,
  cardY: number,
  cardWidth: number,
  cardHeight: number
) {
  const matrix = buildAttendanceQrMatrix(card);
  const box = getQrPlacementPt(cardX, cardY, cardWidth, cardHeight);
  const totalModules = matrix.length + QR_QUIET_ZONE * 2;
  const modulePt = box.width / totalModules;

  // Crisp pure white background and pure black modules for maximum print contrast.
  page.drawRectangle({
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    color: rgb(1, 1, 1),
  });

  for (let rowIndex = 0; rowIndex < matrix.length; rowIndex += 1) {
    const row = matrix[rowIndex];
    let runStart = -1;
    // Merge contiguous horizontal dark runs into single rectangles to keep PDF compact and razor-sharp.
    for (let colIndex = 0; colIndex <= row.length; colIndex += 1) {
      const dark = colIndex < row.length && Boolean(row[colIndex]);
      if (dark && runStart === -1) {
        runStart = colIndex;
      } else if (!dark && runStart !== -1) {
        const runLength = colIndex - runStart;
        page.drawRectangle({
          x: box.x + (runStart + QR_QUIET_ZONE) * modulePt,
          y: box.y + box.height - (rowIndex + QR_QUIET_ZONE + 1) * modulePt,
          width: runLength * modulePt,
          height: modulePt,
          color: rgb(0, 0, 0),
        });
        runStart = -1;
      }
    }
  }
}

function drawCutMarks(page: PDFPage, x: number, y: number, width: number, height: number) {
  const color = rgb(0.35, 0.35, 0.35);
  const lineWidth = 0.35;

  for (const horizontalDirection of [-1, 1] as const) {
    for (const verticalDirection of [-1, 1] as const) {
      const cornerX = horizontalDirection < 0 ? x : x + width;
      const cornerY = verticalDirection < 0 ? y : y + height;
      const horizontalStart = cornerX + horizontalDirection * CUT_MARK_OFFSET;
      const horizontalEnd = horizontalStart + horizontalDirection * CUT_MARK_LENGTH;
      const verticalStart = cornerY + verticalDirection * CUT_MARK_OFFSET;
      const verticalEnd = verticalStart + verticalDirection * CUT_MARK_LENGTH;

      page.drawLine({
        start: { x: horizontalStart, y: verticalStart },
        end: { x: horizontalEnd, y: verticalStart },
        thickness: lineWidth,
        color,
      });
      page.drawLine({
        start: { x: horizontalStart, y: verticalStart },
        end: { x: horizontalStart, y: verticalEnd },
        thickness: lineWidth,
        color,
      });
    }
  }
}

async function waitForFonts() {
  if (typeof document === 'undefined' || !('fonts' in document) || !document.fonts?.ready) return;
  await Promise.race([
    document.fonts.ready.catch(() => undefined),
    new Promise<void>((resolve) => window.setTimeout(resolve, FONT_WAIT_TIMEOUT_MS)),
  ]);
}

function loadHeaderLogo(): Promise<HTMLImageElement> {
  if (!cachedLogoPromise) {
    cachedLogoPromise = new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => {
        cachedLogoPromise = null;
        reject(new Error('Could not load the school crest image (/logos/crest.png). Check your connection and try again.'));
      };
      image.src = HEADER_LOGO_SRC;
    });
  }
  return cachedLogoPromise;
}

export async function renderStudentCardFront(card: StudentCardRecord, options: RenderFrontOptions = {}): Promise<Uint8Array> {
  const normalized = normalizeStudentCardRecord(card);
  const includeQr = options.includeQr ?? true;
  const [logo] = await Promise.all([loadHeaderLogo(), waitForFonts()]);

  const canvas = document.createElement('canvas');
  canvas.width = ART_WIDTH;
  canvas.height = ART_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot render a student card.');

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  drawFront(context, normalized, logo, includeQr);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('Could not encode the student card image.'))), 'image/png');
  });
  return new Uint8Array(await blob.arrayBuffer());
}

function drawFront(context: CanvasRenderingContext2D, card: StudentCardRecord, logo: HTMLImageElement, includeQr: boolean) {
  // Paper base
  context.fillStyle = COLORS.paper;
  context.fillRect(0, 0, ART_WIDTH, ART_HEIGHT);

  // Header band
  context.fillStyle = COLORS.navy;
  context.fillRect(0, 0, ART_WIDTH, HEADER_BAND_HEIGHT);

  // Draw crest centered inside the navy header with generous breathing room
  const logoSize = 136;
  const logoX = 44;
  const logoY = Math.round((HEADER_BAND_HEIGHT - logoSize) / 2);
  context.drawImage(logo, logoX, logoY, logoSize, logoSize);

  // Header typography
  context.textBaseline = 'middle';
  context.textAlign = 'left';
  context.fillStyle = COLORS.white;
  context.font = '700 40px Poppins, Inter, sans-serif';
  context.fillText('ANANDA COLLEGE', 210, 66);
  context.fillStyle = COLORS.gold;
  context.font = '600 22px Inter, sans-serif';
  context.fillText('KARATE ASSOCIATION', 212, 112);
  context.fillStyle = COLORS.subtitle;
  context.font = '600 14px Inter, sans-serif';
  context.fillText('STUDENT IDENTITY CARD', 212, 148);

  // Gold header rule
  context.fillStyle = COLORS.gold;
  context.fillRect(0, HEADER_BAND_HEIGHT, ART_WIDTH, 7);

  // Student identity column
  context.textBaseline = 'middle';
  context.fillStyle = COLORS.muted;
  context.font = '700 15px Inter, sans-serif';
  context.fillText('STUDENT ID', 44, 244);

  context.fillStyle = COLORS.ink;
  drawFittedText(context, card.fullName, 44, 296, 548, 38, 20);

  drawLabeledField(context, 'GRADE / CLASS', card.grade || '—', 44, 370, 210);
  drawLabeledField(context, 'ADMISSION NO.', card.admissionId, 274, 370, 318);

  context.strokeStyle = COLORS.divider;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(44, 466);
  context.lineTo(592, 466);
  context.stroke();

  context.textBaseline = 'middle';
  context.fillStyle = COLORS.muted;
  context.font = '600 12px Inter, sans-serif';
  context.fillText('DISCIPLINE · TRADITION · EXCELLENCE', 44, 514);

  // QR panel frame (white fill + gold border)
  context.fillStyle = COLORS.white;
  context.fillRect(QR_X_PX - 12, QR_Y_PX - 12, QR_SIZE_PX + 24, QR_SIZE_PX + 24);
  context.strokeStyle = COLORS.gold;
  context.lineWidth = 2;
  context.strokeRect(QR_X_PX - 12, QR_Y_PX - 12, QR_SIZE_PX + 24, QR_SIZE_PX + 24);

  if (includeQr) {
    drawRasterAttendanceQr(context, card, QR_X_PX, QR_Y_PX, QR_SIZE_PX);
  }

  context.fillStyle = COLORS.navy;
  context.font = '700 14px Inter, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('ATTENDANCE ID', QR_X_PX + QR_SIZE_PX / 2, QR_Y_PX + QR_SIZE_PX + 36);
  context.textAlign = 'left';

  // Bottom gold band
  context.fillStyle = COLORS.gold;
  context.fillRect(0, ART_HEIGHT - 12, ART_WIDTH, 12);
}

function drawRasterAttendanceQr(context: CanvasRenderingContext2D, card: StudentCardRecord, x: number, y: number, size: number) {
  const matrix = buildAttendanceQrMatrix(card);
  const totalModules = matrix.length + QR_QUIET_ZONE * 2;
  const modulePx = Math.floor(size / totalModules);
  const drawSize = modulePx * totalModules;
  const offsetX = x + Math.round((size - drawSize) / 2);
  const offsetY = y + Math.round((size - drawSize) / 2);

  context.fillStyle = COLORS.white;
  context.fillRect(x, y, size, size);
  context.fillStyle = COLORS.black;

  // Pixel-snapped coordinates eliminate sub-pixel anti-aliasing and bleed.
  for (let rowIndex = 0; rowIndex < matrix.length; rowIndex += 1) {
    for (let colIndex = 0; colIndex < matrix[rowIndex].length; colIndex += 1) {
      if (!matrix[rowIndex][colIndex]) continue;
      context.fillRect(
        offsetX + (colIndex + QR_QUIET_ZONE) * modulePx,
        offsetY + (rowIndex + QR_QUIET_ZONE) * modulePx,
        modulePx,
        modulePx
      );
    }
  }
}

function drawLabeledField(context: CanvasRenderingContext2D, label: string, value: string, x: number, y: number, width: number) {
  context.textBaseline = 'middle';
  context.fillStyle = COLORS.muted;
  context.font = '600 13px Inter, sans-serif';
  context.fillText(label, x, y);
  context.fillStyle = COLORS.ink;
  drawFittedText(context, value, x, y + 32, width, 21, 13);
}

function drawFittedText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  maxFontSize: number,
  minFontSize: number
) {
  let fontSize = maxFontSize;
  context.textBaseline = 'middle';
  context.font = `700 ${fontSize}px Poppins, Inter, sans-serif`;
  while (fontSize > minFontSize && context.measureText(text).width > maxWidth) {
    fontSize -= 1;
    context.font = `700 ${fontSize}px Poppins, Inter, sans-serif`;
  }

  let value = text;
  if (context.measureText(value).width > maxWidth) {
    while (value.length > 1 && context.measureText(`${value}…`).width > maxWidth) value = value.slice(0, -1);
    value = `${value}…`;
  }
  context.fillText(value, x, y);
}

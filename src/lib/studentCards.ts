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
const QR_BOX_MM = 24.5;
const QR_SIZE_PX = Math.round(QR_BOX_MM * MM_TO_PX); // 289 px (~0.74 mm/module with quiet zone)
const QR_FRAME_PAD_PX = 12;
const QR_X_PX = ART_WIDTH - 42 - QR_SIZE_PX; // 680 px (frame 668..981)
const QR_Y_PX = 228; // frame top 216, bottom 529; pill 542..590
const QR_QUIET_ZONE = 4;

const HEADER_LOGO_SRC = '/logos/crest.png';
const HEADER_BAND_HEIGHT = 192;
const FONT_WAIT_TIMEOUT_MS = 1500;

const COLORS = {
  maroon: '#61070C',
  maroonDark: '#470408',
  gold: '#DFAA2C',
  goldLight: '#F3CA5E',
  goldDeep: '#C9901E',
  white: '#FFFFFF',
  black: '#000000',
  ink: '#14181D',
  muted: '#454B52',
  paper: '#FAF9F6',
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

function drawRoundedRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.quadraticCurveTo(x + width, y, x + width, y + r);
  context.lineTo(x + width, y + height - r);
  context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  context.lineTo(x + r, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
}

function drawSpacedText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number,
  align: 'left' | 'center' = 'left'
) {
  const chars = Array.from(text);
  let totalWidth = 0;
  for (let i = 0; i < chars.length; i += 1) {
    totalWidth += context.measureText(chars[i]).width;
    if (i < chars.length - 1) totalWidth += spacing;
  }
  let cursor = align === 'center' ? x - totalWidth / 2 : x;
  context.textAlign = 'left';
  for (const ch of chars) {
    context.fillText(ch, cursor, y);
    cursor += context.measureText(ch).width + spacing;
  }
  return totalWidth;
}

function drawFront(context: CanvasRenderingContext2D, card: StudentCardRecord, logo: HTMLImageElement, includeQr: boolean) {
  // Paper base
  context.fillStyle = COLORS.paper;
  context.fillRect(0, 0, ART_WIDTH, ART_HEIGHT);

  // Subtle top-right dark maroon accent triangle peeking past the gold diagonal stripe
  context.fillStyle = COLORS.maroonDark;
  context.beginPath();
  context.moveTo(855, 0);
  context.lineTo(975, 0);
  context.lineTo(895, 86);
  context.lineTo(820, 86);
  context.closePath();
  context.fill();

  // Main maroon header band with diagonal cut on the right
  context.fillStyle = COLORS.maroon;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(888, 0);
  context.lineTo(712, HEADER_BAND_HEIGHT);
  context.lineTo(0, HEADER_BAND_HEIGHT);
  context.closePath();
  context.fill();

  // Diagonal gold stripe along the right edge of the maroon header
  const goldGrad = context.createLinearGradient(712, HEADER_BAND_HEIGHT, 920, 0);
  goldGrad.addColorStop(0, COLORS.goldDeep);
  goldGrad.addColorStop(0.5, COLORS.goldLight);
  goldGrad.addColorStop(1, COLORS.gold);
  context.fillStyle = goldGrad;
  context.beginPath();
  context.moveTo(888, 0);
  context.lineTo(920, 0);
  context.lineTo(744, HEADER_BAND_HEIGHT);
  context.lineTo(712, HEADER_BAND_HEIGHT);
  context.closePath();
  context.fill();

  // School crest centered on the left side of the maroon band
  const logoSize = 132;
  const logoX = 48;
  const logoY = Math.round((HEADER_BAND_HEIGHT - logoSize) / 2);
  context.drawImage(logo, logoX, logoY, logoSize, logoSize);

  // Vertical gold separator between crest and title
  context.fillStyle = COLORS.gold;
  context.fillRect(204, 30, 3, 132);

  // Header typography: ANANDA COLLEGE / KARATE / --- STUDENT IDENTITY CARD ---
  context.textBaseline = 'middle';
  context.textAlign = 'left';
  context.fillStyle = COLORS.white;
  context.font = '800 41px Poppins, Inter, sans-serif';
  const titleWidth = context.measureText('ANANDA COLLEGE').width;
  context.fillText('ANANDA COLLEGE', 238, 66);

  const karateGrad = context.createLinearGradient(0, 92, 0, 132);
  karateGrad.addColorStop(0, COLORS.goldLight);
  karateGrad.addColorStop(1, COLORS.goldDeep);
  context.fillStyle = karateGrad;
  context.font = '800 39px Poppins, Inter, sans-serif';
  drawSpacedText(context, 'KARATE', 238, 113, 10, 'left');

  // Subtitle with flanking gold rules
  context.font = '600 13px Inter, sans-serif';
  const subtitleText = 'STUDENT IDENTITY CARD';
  const subtitleCenterX = 238 + titleWidth / 2;
  const subtitleSpacing = 2.6;
  const subtitleChars = Array.from(subtitleText);
  let subtitleWidth = 0;
  for (let i = 0; i < subtitleChars.length; i += 1) {
    subtitleWidth += context.measureText(subtitleChars[i]).width;
    if (i < subtitleChars.length - 1) subtitleWidth += subtitleSpacing;
  }
  context.fillStyle = COLORS.white;
  drawSpacedText(context, subtitleText, subtitleCenterX, 156, subtitleSpacing, 'center');

  const ruleGap = 12;
  const leftRuleEnd = subtitleCenterX - subtitleWidth / 2 - ruleGap;
  const rightRuleStart = subtitleCenterX + subtitleWidth / 2 + ruleGap;
  context.fillStyle = COLORS.gold;
  if (leftRuleEnd > 238) {
    context.fillRect(238, 155, leftRuleEnd - 238, 2);
  }
  if (238 + titleWidth > rightRuleStart) {
    context.fillRect(rightRuleStart, 155, 238 + titleWidth - rightRuleStart, 2);
  }

  // Bottom-left diagonal maroon & gold ribbon
  context.fillStyle = COLORS.maroon;
  context.beginPath();
  context.moveTo(0, 562);
  context.lineTo(418, ART_HEIGHT);
  context.lineTo(0, ART_HEIGHT);
  context.closePath();
  context.fill();

  context.fillStyle = COLORS.maroonDark;
  context.beginPath();
  context.moveTo(220, 578);
  context.lineTo(582, ART_HEIGHT);
  context.lineTo(418, ART_HEIGHT);
  context.closePath();
  context.fill();

  const bottomGoldGrad = context.createLinearGradient(0, 536, 420, ART_HEIGHT);
  bottomGoldGrad.addColorStop(0, COLORS.gold);
  bottomGoldGrad.addColorStop(0.5, COLORS.goldLight);
  bottomGoldGrad.addColorStop(1, COLORS.goldDeep);
  context.fillStyle = bottomGoldGrad;
  context.beginPath();
  context.moveTo(0, 538);
  context.lineTo(432, ART_HEIGHT);
  context.lineTo(396, ART_HEIGHT);
  context.lineTo(0, 558);
  context.closePath();
  context.fill();

  // Left Student Identity Column
  const leftX = 42;
  const colRight = 602;
  context.textBaseline = 'middle';
  context.textAlign = 'left';
  context.fillStyle = COLORS.muted;
  context.font = '700 14px Inter, sans-serif';
  context.fillText('STUDENT ID', leftX, 248);

  context.fillStyle = COLORS.ink;
  drawFittedText(context, card.fullName, leftX, 294, colRight - leftX, 36, 18);

  // Horizontal maroon divider under name
  context.fillStyle = COLORS.maroon;
  context.fillRect(leftX, 336, colRight - leftX, 3);

  // Grade / Class (left) and Admission No. (right) split by vertical maroon rule
  context.fillStyle = COLORS.muted;
  context.font = '700 14px Inter, sans-serif';
  context.fillText('GRADE / CLASS', leftX, 376);
  context.fillStyle = COLORS.maroon;
  drawFittedText(context, card.grade || '—', leftX, 422, 152, 44, 18);

  context.fillStyle = COLORS.maroon;
  context.fillRect(212, 364, 3, 92);

  context.fillStyle = COLORS.muted;
  context.font = '700 14px Inter, sans-serif';
  context.fillText('ADMISSION NO.', 242, 376);
  context.fillStyle = COLORS.ink;
  drawFittedText(context, card.admissionId, 242, 420, colRight - 242, 28, 16);

  // Thin fading maroon line above motto
  const mottoRuleGrad = context.createLinearGradient(leftX, 0, colRight, 0);
  mottoRuleGrad.addColorStop(0, COLORS.maroon);
  mottoRuleGrad.addColorStop(0.75, COLORS.maroon);
  mottoRuleGrad.addColorStop(1, 'rgba(97, 7, 12, 0)');
  context.fillStyle = mottoRuleGrad;
  context.fillRect(leftX, 478, colRight - leftX, 2);

  // Motto
  context.textBaseline = 'middle';
  context.fillStyle = COLORS.ink;
  context.font = '700 14px Inter, sans-serif';
  drawSpacedText(context, 'DISCIPLINE  •  TRADITION  •  EXCELLENCE', leftX, 514, 1.2, 'left');

  // Right QR rounded frame (white fill + gold border)
  const frameX = QR_X_PX - QR_FRAME_PAD_PX;
  const frameY = QR_Y_PX - QR_FRAME_PAD_PX;
  const frameW = QR_SIZE_PX + QR_FRAME_PAD_PX * 2;
  const frameH = QR_SIZE_PX + QR_FRAME_PAD_PX * 2;
  drawRoundedRect(context, frameX, frameY, frameW, frameH, 16);
  context.fillStyle = COLORS.white;
  context.fill();
  context.strokeStyle = COLORS.gold;
  context.lineWidth = 4;
  context.stroke();

  if (includeQr) {
    drawRasterAttendanceQr(context, card, QR_X_PX, QR_Y_PX, QR_SIZE_PX);
  }

  // Maroon pill badge underneath QR: --- ATTENDANCE ID ---
  const pillY = frameY + frameH + 14;
  const pillH = 48;
  drawRoundedRect(context, frameX, pillY, frameW, pillH, pillH / 2);
  context.fillStyle = COLORS.maroon;
  context.fill();

  const pillCenterX = frameX + frameW / 2;
  const pillCenterY = pillY + pillH / 2;
  context.font = '700 15px Inter, sans-serif';
  const badgeText = 'ATTENDANCE ID';
  const badgeSpacing = 1.6;
  const badgeChars = Array.from(badgeText);
  let badgeWidth = 0;
  for (let i = 0; i < badgeChars.length; i += 1) {
    badgeWidth += context.measureText(badgeChars[i]).width;
    if (i < badgeChars.length - 1) badgeWidth += badgeSpacing;
  }
  context.fillStyle = COLORS.white;
  drawSpacedText(context, badgeText, pillCenterX, pillCenterY, badgeSpacing, 'center');

  const badgeRulePad = 24;
  const badgeRuleGap = 12;
  const bLeftEnd = pillCenterX - badgeWidth / 2 - badgeRuleGap;
  const bRightStart = pillCenterX + badgeWidth / 2 + badgeRuleGap;
  context.fillStyle = COLORS.gold;
  if (bLeftEnd > frameX + badgeRulePad) {
    context.fillRect(frameX + badgeRulePad, pillCenterY - 1, bLeftEnd - (frameX + badgeRulePad), 2);
  }
  if (frameX + frameW - badgeRulePad > bRightStart) {
    context.fillRect(bRightStart, pillCenterY - 1, frameX + frameW - badgeRulePad - bRightStart, 2);
  }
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

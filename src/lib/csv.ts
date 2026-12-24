import { BELTS } from './/theme';
import { todayISO } from './/dates';

export function downloadCSV(filename, headers, rows) {
  const esc = (v) => {
    let s = String(v ?? '');
    // Neutralize CSV formula injection (=, +, -, @, tab, CR) when opened in Excel/Sheets.
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const csv = [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// --- CSV import -----------------------------------------------------
// RFC-4180-ish parser: quoted fields, escaped quotes, \r\n or \n, BOM.
export function parseCSV(text) {
  const rows = [];
  let row = [],
    field = '',
    inQuotes = false;
  const s = String(text || '').replace(/^\ufeff/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') field += c;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ''));
}

// Header matching is tolerant: case/space/punctuation-insensitive, plus
// common synonyms, so exports from this app and hand-made sheets both work.
export function normHeaderToken(h) {
  return String(h || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export const CSV_HEADER_MAP = {
  name: ['name', 'displayname', 'shortname', 'studentname'],
  full_name: ['fullname', 'fulllegalname', 'legalname'],
  dob: ['dob', 'dateofbirth', 'birthdate', 'birthday'],
  belt: ['belt', 'kyu', 'rank', 'beltrank'],
  grade: ['grade', 'class', 'gradeclass', 'schoolgrade'],
  join_date: ['joindate', 'datejoined', 'enrolldate', 'enrollmentdate', 'registrationdate'],
  birth_cert_no: ['birthcertno', 'birthcertificate', 'birthcertificateno'],
  nic: ['nic', 'postalid', 'nicpostalid'],
  school_admission_no: ['schooladmissionno', 'schooladmissionnumber', 'schooladmission'],
  association_admission_no: ['associationadmissionno', 'associationadmissionnumber', 'associationadmission', 'assocadmissionno'],
  guardian_name: ['guardianname', 'parentname', 'guardian', 'parentguardianname'],
  guardian_phone: ['guardianphone', 'phone', 'phonenumber', 'guardianphonenumber', 'mobile'],
  guardian_whatsapp: ['guardianwhatsapp', 'whatsapp', 'guardianwhatsappnumber'],
  guardian_email: ['guardianemail', 'email', 'emailaddress', 'guardianemailaddress'],
  guardian_address: ['guardianaddress', 'address'],
};
// Recognised but not imported — the database trigger assigns admission IDs.
export const CSV_IGNORED_HEADERS = ['admissionid', 'admissionno', 'admissionnumber', 'admission'];

// Extracts the grade number from messy formats:
// "8-2" → "8", "class 8-2" → "8", "(8-2)" → "8", "8" → "8", "Grade 10" → "10"
export function normalizeGrade(v: string): string | null {
  const s = String(v || '').trim();
  if (!s) return null;
  // Strip common prefixes: "class", "grade", "std", "standard"
  const stripped = s.replace(/^(class|grade|std|standard)\s*/i, '').trim();
  // Remove surrounding brackets/parens
  const clean = stripped
    .replace(/^[([]\s*/, '')
    .replace(/\s*[)\]]$/, '')
    .trim();
  // Extract leading number (before any dash, slash, letter, space)
  const m = clean.match(/^(\d+)/);
  return m ? m[1] : s || null;
}

export function normalizeISODate(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const y = Number(isoMatch[1]),
      mo = Number(isoMatch[2]),
      d = Number(isoMatch[3]);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && y >= 1900 && y <= 2100) {
      const candidate = new Date(y, mo - 1, d);
      if (candidate.getFullYear() === y && candidate.getMonth() === mo - 1 && candidate.getDate() === d) {
        return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
      }
    }
    return '';
  }
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (m) {
    const [, dd, mm, yyRaw] = m;
    let yy = yyRaw;
    if (yy.length === 2) yy = '20' + yy;
    const y = Number(yy),
      mo = Number(mm),
      d = Number(dd);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && y >= 1900 && y <= 2100) {
      const candidate = new Date(y, mo - 1, d); // local, no timezone shift
      // If the date wraps (e.g. Feb 30 → Mar 2), the day/month won't match back
      if (candidate.getFullYear() === y && candidate.getMonth() === mo - 1 && candidate.getDate() === d) {
        return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }
    return ''; // impossible date
  }
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime()) && parsed.getFullYear() >= 1900 && parsed.getFullYear() <= 2100) {
    // Guard against V8 silent wrapping on free-form strings
    const py = parsed.getFullYear(),
      pmo = parsed.getMonth() + 1,
      pd = parsed.getDate();
    const roundTrip = new Date(py, pmo - 1, pd);
    if (roundTrip.getFullYear() === py && roundTrip.getMonth() === pmo - 1 && roundTrip.getDate() === pd) {
      return `${py}-${String(pmo).padStart(2, '0')}-${String(pd).padStart(2, '0')}`;
    }
  }
  return '';
}

// Maps kyu number to canonical belt label (new belt system).
const KYU_TO_BELT: Record<number, string> = {
  10: 'White (10th Kyu)',
  9: 'Yellow (9th Kyu)',
  8: 'Orange (8th Kyu)',
  7: 'Green (7th Kyu)',
  6: 'Purple (6th Kyu)',
  5: 'Blue 1 (5th Kyu)',
  4: 'Blue 2 (4th Kyu)',
  3: 'Brown 1 (3rd Kyu)',
  2: 'Brown 2 (2nd Kyu)',
  1: 'Brown 3 (1st Kyu)',
};

export function normalizeBelt(v) {
  const s = String(v || '').trim();
  if (!s) return null;
  const n = s.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (/^(black|blackbelt|1stdan|dan\d*|shodan)/.test(n)) return 'Black';

  // Match kyu formats: "9th kyu", "kyu 9", "9 kyu", "9th", bare "9"
  const kyuNumMatch = s.match(/(?:kyu\s*(\d{1,2})|(\d{1,2})(?:st|nd|rd|th)?\s*kyu)/i);
  if (kyuNumMatch) {
    const num = parseInt(kyuNumMatch[1] || kyuNumMatch[2], 10);
    if (KYU_TO_BELT[num]) return KYU_TO_BELT[num];
  }
  // Bare number only e.g. "9"
  if (/^\d{1,2}$/.test(s)) {
    const num = parseInt(s, 10);
    if (KYU_TO_BELT[num]) return KYU_TO_BELT[num];
  }
  // Bare ordinal only e.g. "9th", "5th", "3rd", "1st" (no "kyu" word)
  const ordinalMatch = s.match(/^(\d{1,2})(?:st|nd|rd|th)$/i);
  if (ordinalMatch) {
    const num = parseInt(ordinalMatch[1], 10);
    if (KYU_TO_BELT[num]) return KYU_TO_BELT[num];
  }

  let word = s.split(/\s+/)[0].toLowerCase();
  if (word === 'grey') word = 'yellow';
  return (
    BELTS.find((b) => b.toLowerCase().replace(/[^a-z0-9]/g, '') === n) || BELTS.find((b) => b.toLowerCase().split(' ')[0] === word) || null
  );
}

// Maps CSV rows to student records. Returns { valid, skipped } where skipped
// is [{ row, name, reason }] — row numbers are 1-based file lines.
export function csvToStudents(headers, rows, roster) {
  const safeHeaders = Array.isArray(headers) ? headers : [];
  const safeRows = Array.isArray(rows) ? rows : [];
  const safeRoster = Array.isArray(roster) ? roster : [];
  const idx = {};
  safeHeaders.forEach((h, i) => {
    const t = normHeaderToken(h);
    if (!t || CSV_IGNORED_HEADERS.includes(t)) return;
    for (const [key, aliases] of Object.entries(CSV_HEADER_MAP)) {
      if (aliases.includes(t)) {
        idx[key] = i;
        break;
      }
    }
  });
  const rosterKeys = new Set(safeRoster.filter(Boolean).map((s) => normHeaderToken(s.full_name || s.name)));
  const valid = [],
    skipped = [];
  const seen = new Set();
  safeRows.forEach((cells, ri) => {
    const safeCells = Array.isArray(cells) ? cells : [];
    const get = (k) => {
      const i = idx[k];
      return i === undefined ? '' : String(safeCells[i] ?? '').trim();
    };
    const name = get('name') || get('full_name');
    const dob = normalizeISODate(get('dob'));
    const reason = [];
    if (!name) reason.push('missing name');
    if (!dob) reason.push('missing/invalid date of birth');
    const key = normHeaderToken(get('full_name') || name);
    if (key && rosterKeys.has(key)) reason.push('already in roster');
    if (key && seen.has(key)) reason.push('duplicate in file');
    if (reason.length) {
      skipped.push({ row: ri + 2, name: name || '(no name)', reason: reason.join(', ') });
      return;
    }
    seen.add(key);
    valid.push({
      name,
      full_name: get('full_name') || name,
      dob,
      belt: normalizeBelt(get('belt')) || 'White (10th Kyu)',
      grade: normalizeGrade(get('grade')),
      join_date: normalizeISODate(get('join_date')) || todayISO(),
      birth_cert_no: get('birth_cert_no') || null,
      nic: get('nic') || null,
      school_admission_no: get('school_admission_no') || null,
      association_admission_no: get('association_admission_no') || null,
      guardian_name: get('guardian_name') || null,
      guardian_phone: get('guardian_phone') || null,
      guardian_whatsapp: get('guardian_whatsapp') || null,
      guardian_email: get('guardian_email') || null,
      guardian_address: get('guardian_address') || null,
    });
  });
  return { valid, skipped };
}

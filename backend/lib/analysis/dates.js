// Date parsing for printed Indian documents (day first). Pure functions.

const MONTHS = {
  JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, SEPT: 9, OCT: 10, NOV: 11, DEC: 12,
};
const MONTH_NAMES = "JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|APR(?:IL)?|MAY|JUNE?|JULY?|AUG(?:UST)?|SEPT?(?:EMBER)?|OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?";

const pad = (n) => String(n).padStart(2, "0");

export function isoDate(year, month, day) {
  if (year < 100) year += year > (new Date().getFullYear() % 100) + 20 ? 1900 : 2000;
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

// Separators include the ones OCR produces for slashes
const SEP = "[\\/\\-.,| ]\\s*";
export const DATE_PATTERN = new RegExp(
  [
    `\\b(\\d{4})-(\\d{1,2})-(\\d{1,2})\\b`, // ISO
    `\\b(\\d{1,2})${SEP}(\\d{1,2})${SEP}(\\d{4}|\\d{2})\\b`, // 15/08/1990, 15-08-90
    `\\b(\\d{1,2})(?:st|nd|rd|th)?${SEP}?(${MONTH_NAMES})\\.?,?${SEP}?(\\d{4})\\b`, // 15-Aug-1990, 15 August 1990
    `\\b(${MONTH_NAMES})\\.?\\s+(\\d{1,2}),?\\s+(\\d{4})\\b`, // August 15, 1990
  ].join("|"),
  "gi",
);

function fromMatch(m) {
  if (m[1]) return isoDate(Number(m[1]), Number(m[2]), Number(m[3]));
  if (m[4]) return isoDate(Number(m[6]), Number(m[5]), Number(m[4]));
  if (m[7]) return isoDate(Number(m[9]), MONTHS[m[8].slice(0, 3).toUpperCase()], Number(m[7]));
  if (m[10]) return isoDate(Number(m[12]), MONTHS[m[10].slice(0, 3).toUpperCase()], Number(m[11]));
  return null;
}

// Every date in the text, in order, with where it was found
export function findDates(text) {
  const found = [];
  for (const m of String(text || "").matchAll(DATE_PATTERN)) {
    const iso = fromMatch(m);
    if (iso) found.push({ iso, raw: m[0], index: m.index });
  }
  return found;
}

export const parseDate = (text) => findDates(text)[0]?.iso ?? null;

// MRZ dates are YYMMDD; birth dates are in the past, expiry dates may be in the future
export function mrzDate(value, { future = false } = {}) {
  if (!/^\d{6}$/.test(value)) return null;
  const yy = Number(value.slice(0, 2));
  const nowYY = new Date().getFullYear() % 100;
  const century = future ? (yy <= nowYY + 30 ? 2000 : 1900) : yy <= nowYY ? 2000 : 1900;
  return isoDate(century + yy, Number(value.slice(2, 4)), Number(value.slice(4, 6)));
}

export function todayIso(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function daysBetween(fromIso, toIso) {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86400000);
}

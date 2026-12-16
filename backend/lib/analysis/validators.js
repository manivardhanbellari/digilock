// Format checks for Indian document numbers. All functions are pure.

// Verhoeff tables (used by UIDAI for the Aadhaar check digit)
const D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 0, 6, 7, 8, 9, 5], [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7], [4, 0, 1, 2, 3, 9, 5, 6, 7, 8], [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2], [7, 6, 5, 9, 8, 2, 1, 0, 4, 3], [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 5, 7, 6, 2, 8, 3, 0, 9, 4], [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7], [9, 4, 5, 3, 1, 2, 6, 8, 7, 0], [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5], [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];
const INV = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9];

export function verhoeffValid(digits) {
  let c = 0;
  [...digits].reverse().forEach((digit, i) => { c = D[c][P[i % 8][Number(digit)]]; });
  return c === 0;
}

export function verhoeffCheckDigit(digits) {
  let c = 0;
  [...digits].reverse().forEach((digit, i) => { c = D[c][P[(i + 1) % 8][Number(digit)]]; });
  return String(INV[c]);
}

// RTO state and union territory codes used in driving licences and vehicle numbers
export const STATE_CODES = new Set([
  "AN", "AP", "AR", "AS", "BR", "CG", "CH", "DD", "DL", "DN", "GA", "GJ", "HP", "HR", "JH", "JK", "KA", "KL", "LA", "LD",
  "MH", "ML", "MN", "MP", "MZ", "NL", "OD", "OR", "PB", "PY", "RJ", "SK", "TN", "TR", "TS", "UK", "UA", "UP", "WB", "CT", "TG",
]);

const compact = (value) => String(value || "").toUpperCase().replace(/[\s\-./]/g, "");

// Each kind: normalise the raw text, check it, and say what a valid one looks like
export const NUMBER_KINDS = {
  aadhaar: {
    label: "Aadhaar number",
    normalise: (value) => String(value || "").replace(/\D/g, ""),
    valid: (n) => /^[2-9]\d{11}$/.test(n) && verhoeffValid(n),
    format: (n) => n.replace(/(\d{4})(?=\d)/g, "$1 "),
    hint: "12 digits that don't start with 0 or 1",
  },
  pan: {
    label: "PAN",
    normalise: compact,
    // The fourth letter says who holds it: P person, C company, H HUF, F firm and so on
    valid: (n) => /^[A-Z]{3}[ABCFGHJLPT][A-Z]\d{4}[A-Z]$/.test(n),
    format: (n) => n,
    hint: "5 letters, 4 digits and a letter, like ABCPE1234F",
  },
  passport: {
    label: "Passport number",
    normalise: compact,
    valid: (n) => /^[A-Z][1-9]\d{5}[1-9]$/.test(n),
    format: (n) => n,
    hint: "a letter and 7 digits, like M1234567",
  },
  drivingLicence: {
    label: "Driving licence number",
    normalise: compact,
    // State code, RTO code, year of issue, then a 7-digit serial
    valid: (n) => {
      const match = /^([A-Z]{2})(\d{2})((?:19|20)\d{2})(\d{7})$/.exec(n);
      return Boolean(match) && STATE_CODES.has(match[1]) && Number(match[3]) <= new Date().getFullYear();
    },
    format: (n) => n.replace(/^([A-Z]{2}\d{2})/, "$1 "),
    hint: "state code, RTO code, year and serial, like MH12 20110012345",
  },
  epic: {
    label: "Voter ID (EPIC) number",
    normalise: compact,
    valid: (n) => /^[A-Z]{3}\d{7}$/.test(n),
    format: (n) => n,
    hint: "3 letters and 7 digits, like ABC1234567",
  },
  vehicle: {
    label: "Vehicle registration number",
    normalise: compact,
    valid: (n) => {
      if (/^\d{2}BH\d{4}[A-Z]{1,2}$/.test(n)) return true; // Bharat series
      const match = /^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/.exec(n);
      return Boolean(match) && STATE_CODES.has(match[1]) && match[4].length === 4;
    },
    format: (n) => n.replace(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{4})$/, (_, a, b, c, d) => [a, b, c, d].filter(Boolean).join(" ")),
    hint: "like MH 12 AB 1234",
  },
  ifsc: {
    label: "IFSC",
    normalise: compact,
    valid: (n) => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(n),
    format: (n) => n,
    hint: "4 letters, 0, then 6 letters or digits",
  },
};

export function checkNumber(kind, raw) {
  const spec = NUMBER_KINDS[kind];
  if (!spec) return { value: String(raw || "").trim(), valid: null };
  const normalised = spec.normalise(raw);
  const valid = spec.valid(normalised);
  return { value: valid ? spec.format(normalised) : String(raw || "").trim(), normalised, valid };
}

// Shows only the last four letters or digits, keeping spaces and dashes
export function maskNumber(value) {
  const text = String(value || "");
  const total = text.replace(/[\s\-/]/g, "").length;
  let seen = 0;
  return [...text].map((ch) => {
    if (/[\s\-/]/.test(ch)) return ch;
    seen += 1;
    return seen > total - 4 ? ch : "X";
  }).join("");
}

// Compares numbers ignoring spaces, dashes and case
export const sameNumber = (a, b) => Boolean(a && b) && compact(a) === compact(b);
export const compactNumber = compact;

// OCR often confuses these; fix them by the position's expected character class
const TO_DIGIT = { O: "0", D: "0", Q: "0", I: "1", L: "1", "|": "1", Z: "2", S: "5", B: "8", G: "6", T: "7" };
const TO_LETTER = { 0: "O", 1: "I", 2: "Z", 5: "S", 8: "B", 6: "G", 4: "A", 7: "T" };

// pattern: L for a letter, D for a digit, e.g. "LLLLLDDDDL" for PAN
export function fixByPattern(raw, pattern) {
  const chars = compact(raw);
  if (chars.length !== pattern.length) return null;
  let out = "";
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = chars[i];
    if (pattern[i] === "D") out += /\d/.test(ch) ? ch : TO_DIGIT[ch] ?? "?";
    else out += /[A-Z]/.test(ch) ? ch : TO_LETTER[ch] ?? "?";
  }
  return out.includes("?") ? null : out;
}

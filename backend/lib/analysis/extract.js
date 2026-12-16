// Rule-based reading of OCR text from Indian documents. Pure functions: text in, fields out.
import { findDates, mrzDate, todayIso } from "./dates.js";
import { checkNumber, fixByPattern, maskNumber, NUMBER_KINDS, STATE_CODES } from "./validators.js";

const STATES = {
  AP: "Andhra Pradesh", AR: "Arunachal Pradesh", AS: "Assam", BR: "Bihar", CG: "Chhattisgarh", CT: "Chhattisgarh", CH: "Chandigarh",
  DL: "Delhi", GA: "Goa", GJ: "Gujarat", HP: "Himachal Pradesh", HR: "Haryana", JH: "Jharkhand", JK: "Jammu and Kashmir",
  KA: "Karnataka", KL: "Kerala", LA: "Ladakh", MH: "Maharashtra", ML: "Meghalaya", MN: "Manipur", MP: "Madhya Pradesh",
  MZ: "Mizoram", NL: "Nagaland", OD: "Odisha", OR: "Odisha", PB: "Punjab", PY: "Puducherry", RJ: "Rajasthan", SK: "Sikkim",
  TN: "Tamil Nadu", TR: "Tripura", TS: "Telangana", TG: "Telangana", UK: "Uttarakhand", UA: "Uttarakhand", UP: "Uttar Pradesh",
  WB: "West Bengal", AN: "Andaman and Nicobar Islands", DD: "Daman and Diu", DN: "Dadra and Nagar Haveli", LD: "Lakshadweep",
};

// Keywords with weights: 3 is decisive, 1 is a hint. Hindi forms are included.
export const DOCUMENT_TYPES = {
  aadhaar: {
    label: "Aadhaar Card", category: "Identity", numberKind: "aadhaar",
    keywords: [[/aadhaa?r|आधार/i, 3], [/unique identification authority|uidai/i, 3], [/government of india|भारत सरकार/i, 1], [/\bVID\b/, 1], [/mera aadhaar|मेरा आधार/i, 2]],
  },
  pan: {
    label: "PAN Card", category: "Identity", numberKind: "pan",
    keywords: [[/income\s*tax\s*department|आयकर विभाग/i, 3], [/permanent\s*account\s*number|स्थायी लेखा संख्या/i, 3], [/\bPAN\b/, 1]],
  },
  passport: {
    label: "Passport", category: "Identity", numberKind: "passport",
    keywords: [[/passport|पासपोर्ट/i, 3], [/republic of india|भारत गणराज्य/i, 2], [/P<IND/, 3], [/place of issue/i, 1], [/given name/i, 1], [/surname/i, 1]],
  },
  drivingLicence: {
    label: "Driving Licence", category: "Identity", numberKind: "drivingLicence",
    keywords: [[/driving\s*licen[cs]e|चालन अनुज्ञप्ति|ड्राइविंग/i, 3], [/\bDL\s*No/i, 2], [/transport department/i, 2], [/\b(?:LMV|MCWG|MCW\/?G|TRANS)\b/, 1], [/validity\s*\(\s*(?:NT|TR)\s*\)/i, 2], [/\bCOV\b|class of vehicle/i, 1]],
  },
  voterId: {
    label: "Voter ID Card", category: "Identity", numberKind: "epic",
    keywords: [[/election commission|निर्वाचन आयोग/i, 3], [/elector'?s?|निर्वाचक/i, 2], [/identity card/i, 1], [/\bEPIC\b/i, 2]],
  },
  vehicleRc: {
    label: "Vehicle RC", category: "Vehicle", numberKind: "vehicle",
    keywords: [[/registration certificate/i, 2], [/chassis\s*(?:no|number)/i, 3], [/engine\s*(?:no|number)/i, 2], [/regn\.?\s*(?:no|number|date)|registration\s*(?:no|number)/i, 1], [/maker|model|fuel/i, 1], [/owner'?s?\s*name/i, 1]],
  },
  insurance: {
    label: "Insurance Policy", category: "Finance", numberKind: null,
    keywords: [[/policy\s*(?:no|number|#)/i, 3], [/insurance|assurance|बीमा/i, 2], [/sum\s*(?:insured|assured)|premium/i, 2], [/period of insurance|policy period/i, 2], [/insured|nominee/i, 1]],
  },
  birthCertificate: {
    label: "Birth Certificate", category: "Family", numberKind: null,
    keywords: [[/birth certificate|certificate of birth|जन्म प्रमाण/i, 3], [/registration of births|births and deaths/i, 3], [/place of birth/i, 1], [/name of (?:the )?mother|mother'?s name/i, 1]],
  },
  marriageCertificate: {
    label: "Marriage Certificate", category: "Family", numberKind: null,
    keywords: [[/marriage certificate|certificate of marriage|विवाह प्रमाण/i, 3], [/registration of marriage|marriage act|marriage registration/i, 3], [/date of marriage|solemni[sz]ed/i, 2], [/bride|bridegroom|husband|wife/i, 1]],
  },
  marksheet: {
    label: "Marksheet", category: "Education", numberKind: null,
    keywords: [[/marks?\s*(?:sheet|statement)|statement of marks|grade\s*(?:sheet|card)|अंक पत्र/i, 3], [/board of (?:secondary|higher|school)|central board|cbse|icse|university|council for/i, 2], [/\broll\s*(?:no|number)|enrol?ment\s*(?:no|number)|seat\s*no/i, 2], [/examination|result|cgpa|sgpa|grand total|division/i, 1], [/degree|diploma|bachelor|master of|graduat/i, 2]],
  },
  bankStatement: {
    label: "Bank Statement", category: "Finance", numberKind: null,
    keywords: [[/statement of account|account statement|bank statement/i, 3], [/opening balance|closing balance/i, 2], [/\bIFSC\b/i, 2], [/withdrawal|deposit|debit|credit|transaction/i, 1], [/a\/?c\s*no|account\s*(?:no|number)/i, 1]],
  },
  utilityBill: {
    label: "Utility Bill", category: "Property", numberKind: null,
    keywords: [[/electricity|power distribution|discom|water supply|piped gas|broadband|telephone bill/i, 3], [/consumer\s*(?:no|number|name)|\bCA\s*No|service\s*no|\bK\s*No/i, 2], [/bill\s*(?:date|no|month)|due date|amount payable|net payable/i, 2], [/units?\s*consumed|meter|tariff|kwh/i, 2]],
  },
};

const NAME_STOP = /\b(india|government|govt|department|card|number|date|birth|male|female|address|signature|account|income|tax|permanent|election|commission|republic|passport|licen[cs]e|authority|certificate|insurance|policy|bank|statement|valid|issue|identity|elector|registration|board|university|total|vehicle|owner|father|mother|husband|wife|unique|identification|aadhaar|dob|year)\b/i;

export function looksLikeName(value) {
  const text = String(value || "").trim();
  if (!/^[A-Za-z][A-Za-z.' ]{1,58}[A-Za-z.]$/.test(text)) return false;
  const words = text.split(/\s+/);
  return words.length >= 1 && words.length <= 5 && !NAME_STOP.test(text) && words.some((w) => w.replace(/\./g, "").length >= 3);
}

const cleanName = (value) => value.replace(/[^A-Za-z.' ]+/g, " ").replace(/\s+/g, " ").trim();

const lineList = (text) => String(text || "").split(/\r?\n/).map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);

// The value after a label on the same line, or on one of the next two lines
function labelled(lines, label, accept = (v) => v.length > 0, { exclude } = {}) {
  for (let i = 0; i < lines.length; i += 1) {
    const match = label.exec(lines[i]);
    if (!match || exclude?.test(lines[i].slice(0, match.index + match[0].length))) continue;
    const rest = lines[i].slice(match.index + match[0].length).replace(/^[\s:;|.\-–)/]+/, "").trim();
    if (rest && accept(rest)) return { value: rest, confidence: 0.85, line: i };
    for (const j of [i + 1, i + 2]) {
      if (lines[j] && accept(lines[j])) return { value: lines[j], confidence: 0.72, line: j };
    }
  }
  return null;
}

function labelledName(lines, label, options) {
  const found = labelled(lines, label, (v) => looksLikeName(cleanName(v.split(/\s{2,}|\|/)[0])), options);
  return found && { ...found, value: cleanName(found.value.split(/\s{2,}|\|/)[0]) };
}

function labelledDate(lines, label, { pick = 0 } = {}) {
  for (let i = 0; i < lines.length; i += 1) {
    const match = label.exec(lines[i]);
    if (!match) continue;
    const after = findDates(lines[i].slice(match.index + match[0].length));
    if (after[pick]) return { value: after[pick].iso, confidence: 0.88, line: i };
    for (const j of [i + 1, i + 2]) {
      const next = findDates(lines[j] || "");
      if (next[pick]) return { value: next[pick].iso, confidence: 0.75, line: j };
    }
  }
  return null;
}

const LABELS = {
  dob: /date\s*of\s*birth|\bD\.?\s?O\.?\s?B\b|birth\s*date|जन्म\s*(?:तिथि|तारीख)/i,
  issue: /date\s*of\s*issue|issue\s*date|issued\s*on|\bD\.?O\.?I\b|date\s*of\s*registration|regn\.?\s*date|date\s*of\s*regn\.?|registration\s*date|bill\s*date|date\s*of\s*declaration|(?:policy\s*)?start\s*date|\bdated\s*:/i,
  expiry: /date\s*of\s*expiry|expiry\s*date|valid\s*(?:till|upto|up\s*to|until)|validity\s*(?:\(\s*NT\s*\))?|expires?\s*on|date\s*of\s*expiration|policy\s*end\s*date|regn\.?\s*validity|fitness\s*valid/i,
  father: /father'?s?\s*name|name\s*of\s*(?:the\s*)?father|पिता\s*का\s*नाम|\bS\s*\/\s*O\b|\bD\s*\/\s*O\b|son\s*of|daughter\s*of|S\s*\/\s*D\s*\/\s*W\s*(?:of)?/i,
  mother: /mother'?s?\s*name|name\s*of\s*(?:the\s*)?mother|माता\s*का\s*नाम/i,
};
const RELATIVE = /father|mother|husband|wife|spouse|guardian|relation|s\s*\/\s*o|d\s*\/\s*o|w\s*\/\s*o|owner'?s?\s*father/i;

function findGender(text) {
  const match = /\b(MALE|FEMALE|TRANSGENDER)\b|(पुरुष)|(महिला)/i.exec(text);
  if (!match) return null;
  const value = match[2] ? "Male" : match[3] ? "Female" : match[1][0].toUpperCase() + match[1].slice(1).toLowerCase();
  return { value, confidence: 0.85 };
}

// ---- Numbers ----

const CANDIDATES = {
  pan: (text) => {
    const out = [];
    for (const raw of text.toUpperCase().match(/(?<![A-Z0-9])[A-Z0-9|]{5}\s?[A-Z0-9|]{4}\s?[A-Z0-9|](?![A-Z0-9])/g) || []) {
      const exact = raw.replace(/\s/g, "");
      if (NUMBER_KINDS.pan.valid(exact)) out.push({ value: exact, confidence: 0.96 });
      else {
        const fixed = fixByPattern(exact, "LLLLLDDDDL");
        if (fixed && NUMBER_KINDS.pan.valid(fixed)) out.push({ value: fixed, confidence: 0.7, corrected: true });
      }
    }
    return out;
  },
  aadhaar: (text) => {
    const out = [];
    const re = /(?<![\dA-Za-z][ ]?)([0-9OoIlSB]{4})[ ]?([0-9OoIlSB]{4})[ ]?([0-9OoIlSB]{4})(?![ ]?[\dA-Za-z])/g;
    for (const m of text.matchAll(re)) {
      const raw = m[1] + m[2] + m[3];
      const digits = fixByPattern(raw, "DDDDDDDDDDDD");
      if (!digits) continue;
      const valid = NUMBER_KINDS.aadhaar.valid(digits);
      out.push({ value: digits, confidence: valid ? (digits === raw ? 0.97 : 0.75) : 0.35, invalid: !valid, corrected: digits !== raw });
    }
    return out;
  },
  passport: (text) => {
    const out = [];
    for (const raw of text.toUpperCase().match(/(?<![A-Z0-9<])[A-Z]\s?[0-9OISB]{7}(?![A-Z0-9])/g) || []) {
      const fixed = fixByPattern(raw, "LDDDDDDD");
      if (fixed && NUMBER_KINDS.passport.valid(fixed)) out.push({ value: fixed, confidence: fixed === raw.replace(/\s/g, "") ? 0.85 : 0.65 });
    }
    return out;
  },
  drivingLicence: (text) => {
    const out = [];
    const re = /(?<![A-Z0-9])([A-Z]{2})[\s-]?(\d{2})[\s-]?((?:19|20)\d{2})[\s-]?(\d{7})(?!\d)/g;
    for (const m of text.toUpperCase().matchAll(re)) {
      const value = m[1] + m[2] + m[3] + m[4];
      const valid = NUMBER_KINDS.drivingLicence.valid(value);
      out.push({ value, confidence: valid ? 0.92 : 0.4, invalid: !valid });
    }
    return out;
  },
  epic: (text) => {
    const out = [];
    for (const raw of text.toUpperCase().match(/(?<![A-Z0-9])[A-Z0-9|]{3}\s?[A-Z0-9|]{7}(?![A-Z0-9])/g) || []) {
      const exact = raw.replace(/\s/g, "");
      if (NUMBER_KINDS.epic.valid(exact)) out.push({ value: exact, confidence: 0.92 });
      else {
        const fixed = fixByPattern(exact, "LLLDDDDDDD");
        if (fixed && /[A-Z]/.test(exact.slice(0, 3)) && NUMBER_KINDS.epic.valid(fixed)) out.push({ value: fixed, confidence: 0.65 });
      }
    }
    return out;
  },
  vehicle: (text) => {
    const out = [];
    const re = /(?<![A-Z0-9])([A-Z]{2})[\s-]?(\d{1,2})[\s-]?([A-Z]{0,3})[\s-]?(\d{4})(?![A-Z0-9])|(?<![A-Z0-9])(\d{2})\s?BH\s?(\d{4})\s?([A-Z]{1,2})(?![A-Z0-9])/g;
    for (const m of text.toUpperCase().matchAll(re)) {
      const value = m[5] ? `${m[5]}BH${m[6]}${m[7]}` : m[1] + m[2] + m[3] + m[4];
      if (!m[5] && !STATE_CODES.has(m[1])) continue;
      if (NUMBER_KINDS.vehicle.valid(value)) out.push({ value, confidence: 0.85 });
    }
    return out;
  },
};

const NUMBER_LABELS = {
  insurance: /policy\s*(?:no|number|#)\.?/i,
  birthCertificate: /registration\s*(?:no|number)\.?|reg\.?\s*no\.?|certificate\s*(?:no|number)\.?/i,
  marriageCertificate: /registration\s*(?:no|number)\.?|reg\.?\s*no\.?|certificate\s*(?:no|number)\.?/i,
  marksheet: /roll\s*(?:no|number)\.?|enrol?ment\s*(?:no|number)\.?|seat\s*(?:no|number)\.?|registration\s*(?:no|number)\.?|certificate\s*(?:no|number)\.?/i,
  bankStatement: /a\s*\/?\s*c\s*(?:no|number)\.?|account\s*(?:no|number)\.?/i,
  utilityBill: /consumer\s*(?:no|number)\.?|\bCA\s*(?:no|number)\.?|service\s*(?:no|number)\.?|\bK\s*No\.?|account\s*(?:no|number)\.?|customer\s*id|\bBP\s*No\.?/i,
  other: /(?:document|certificate|registration|reference|ref|id)\s*(?:no|number|#)\.?/i,
};

const firstToken = (value) => (/^[A-Z0-9][A-Z0-9/-]{3,29}/i.exec(value.replace(/^[#:\s]+/, ""))?.[0] || "").replace(/[-/]+$/, "");

function findNumber(type, text, lines) {
  const kind = DOCUMENT_TYPES[type]?.numberKind;
  if (kind) {
    // A number on a labelled line wins over one found elsewhere in the text
    const candidates = CANDIDATES[kind](text);
    const valid = candidates.filter((c) => !c.invalid);
    const best = (valid.length ? valid : candidates).sort((a, b) => b.confidence - a.confidence)[0];
    return best ? { value: NUMBER_KINDS[kind].format(best.value), confidence: best.confidence, valid: !best.invalid, kind } : null;
  }
  const label = NUMBER_LABELS[type] || NUMBER_LABELS.other;
  const found = labelled(lines, label, (v) => /\d/.test(firstToken(v)));
  if (!found) return null;
  let value = firstToken(found.value);
  if (type === "bankStatement") value = value.replace(/[^\dX]/gi, "");
  return value ? { value, confidence: found.confidence, valid: null, kind: null } : null;
}

// ---- Passport machine-readable zone ----

const MRZ_WEIGHTS = [7, 3, 1];
const mrzValue = (ch) => (ch === "<" ? 0 : /\d/.test(ch) ? Number(ch) : ch.charCodeAt(0) - 55);
export const mrzCheck = (field) => String([...field].reduce((sum, ch, i) => sum + mrzValue(ch) * MRZ_WEIGHTS[i % 3], 0) % 10);

export function parseMrz(text) {
  const lines = String(text).toUpperCase().replace(/[«‹]/g, "<").split(/\r?\n/).map((l) => l.replace(/\s/g, ""));
  const second = lines.map((l) => /([A-Z0-9<]{9})(\d)([A-Z<]{3})(\d{6})(\d)([MFX<])(\d{6})(\d)/.exec(l)).find(Boolean);
  if (!second) return null;
  const [, number, numberCheck, , dob, dobCheck, sex, expiry, expiryCheck] = second;
  const checks = [mrzCheck(number) === numberCheck, mrzCheck(dob) === dobCheck, mrzCheck(expiry) === expiryCheck];
  const first = lines.find((l) => /^P[<K][A-Z<]{3}/.test(l));
  let surname = "", given = "";
  if (first) {
    [surname, given = ""] = first.slice(5).replace(/K(?=<)/g, "<").split("<<");
    surname = surname.replace(/<+/g, " ").trim();
    given = given.replace(/<+/g, " ").trim();
  }
  const ok = checks.filter(Boolean).length;
  return {
    number: number.replace(/<+$/, ""), numberValid: checks[0],
    dob: mrzDate(dob), dobValid: checks[1], expiry: mrzDate(expiry, { future: true }), expiryValid: checks[2],
    sex: { M: "Male", F: "Female" }[sex] || null,
    name: [given, surname].filter(Boolean).join(" ") || null,
    confidence: ok === 3 ? 0.98 : ok === 2 ? 0.8 : 0.5,
  };
}

// ---- Type detection ----

export function detectType(text) {
  const scores = Object.entries(DOCUMENT_TYPES).map(([id, spec]) => {
    let score = spec.keywords.reduce((sum, [re, weight]) => sum + (re.test(text) ? weight : 0), 0);
    if (spec.numberKind && score > 0 && CANDIDATES[spec.numberKind](text).some((c) => !c.invalid)) score += 2;
    return { id, score };
  }).sort((a, b) => b.score - a.score);
  const [best, second] = scores;
  if (best.score < 3) return { id: "other", confidence: best.score === 0 ? 0.9 : 0.6, scores };
  let confidence = 1 - Math.exp(-best.score / 3);
  if (second.score > 0) confidence *= 1 - (0.5 * second.score) / best.score;
  return { id: best.id, confidence: Math.round(Math.max(0.3, Math.min(0.98, confidence)) * 100) / 100, scores };
}

// ---- Issuers ----

const BANKS = [
  "State Bank of India", "HDFC Bank", "ICICI Bank", "Axis Bank", "Kotak Mahindra Bank", "Punjab National Bank", "Bank of Baroda",
  "Canara Bank", "Union Bank of India", "Central Bank of India", "Bank of India", "Indian Overseas Bank", "Indian Bank", "IDFC First Bank",
  "Yes Bank", "IndusInd Bank", "UCO Bank", "Federal Bank", "South Indian Bank", "Karnataka Bank", "AU Small Finance Bank", "India Post Payments Bank",
];

function findLine(lines, re) {
  const line = lines.find((l) => re.test(l));
  return line ? { value: line.replace(/[^\w&.,()' -]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 100), confidence: 0.7 } : null;
}

function findIssuer(type, lines, number) {
  const fixed = (value) => ({ value, confidence: 0.9 });
  switch (type) {
    case "aadhaar": return fixed("Unique Identification Authority of India");
    case "pan": return fixed("Income Tax Department, Govt. of India");
    case "voterId": return fixed("Election Commission of India");
    case "passport": {
      const place = labelled(lines, /place\s*of\s*issue/i, (v) => /^[A-Za-z][A-Za-z ]{2,30}$/.test(v));
      return place ? { value: `Passport Office, ${place.value}`, confidence: place.confidence } : fixed("Ministry of External Affairs, Govt. of India");
    }
    case "drivingLicence":
    case "vehicleRc": {
      const authority = labelled(lines, /(?:licensing|issuing|registering)\s*authority/i, (v) => /[A-Za-z]{3}/.test(v));
      if (authority) return { value: authority.value.slice(0, 80), confidence: authority.confidence };
      const state = STATES[number?.value?.slice(0, 2)];
      return state ? { value: `Transport Department, ${state}`, confidence: 0.6 } : null;
    }
    case "insurance": return findLine(lines, /life insurance corporation|(?:insurance|assurance)\s*(?:co(?:mpany)?\.?|corporation)?\s*(?:ltd|limited)/i) || findLine(lines, /insurance/i);
    case "bankStatement": {
      const bank = BANKS.find((name) => lines.some((l) => l.toLowerCase().includes(name.toLowerCase())));
      return bank ? { value: bank, confidence: 0.85 } : findLine(lines, /\bbank\b/i);
    }
    case "marksheet": return findLine(lines, /board|university|council|institute|vidyapeeth/i);
    case "birthCertificate":
    case "marriageCertificate": return findLine(lines, /municipal|corporation|panchayat|registrar|nagar|government of/i);
    case "utilityBill": return findLine(lines, /(?:limited|ltd|board|corporation|nigam|discom)/i);
    default: return null;
  }
}

// ---- Main ----

const field = (key, label, found, extra = {}) => found && found.value ? { key, label, value: found.value, confidence: found.confidence, ...extra } : null;

function holderName(type, lines) {
  const exclude = RELATIVE;
  const byLabel = {
    aadhaar: null,
    pan: /(?:^|\/\s*)name\b/i,
    passport: null,
    drivingLicence: /\bname\b/i,
    voterId: /elector'?s?\s*name|\bname\b/i,
    vehicleRc: /owner'?s?\s*name|name\s*of\s*(?:the\s*)?owner|registered\s*owner/i,
    insurance: /insured'?s?\s*name|name\s*of\s*(?:the\s*)?insured|policy\s*holder(?:'?s)?\s*(?:name)?|proposer(?:'?s)?\s*(?:name)?|life\s*assured/i,
    birthCertificate: /name\s*of\s*(?:the\s*)?child|child'?s\s*name|\bname\b/i,
    marksheet: /name\s*of\s*(?:the\s*)?(?:candidate|student)|(?:candidate|student)'?s?\s*name|this\s*is\s*to\s*certify\s*that|\bname\b/i,
    bankStatement: /account\s*(?:holder|name)|customer\s*name|\bname\b/i,
    utilityBill: /consumer\s*name|customer\s*name|\bname\b/i,
    other: /\bname\b/i,
  }[type];
  if (byLabel) {
    const found = labelledName(lines, byLabel, { exclude });
    if (found) return found;
  }
  if (type === "aadhaar" || type === "pan" || type === "other") {
    // Aadhaar prints the name just above the date of birth; old PAN cards print it first
    const dobLine = lines.findIndex((l) => LABELS.dob.test(l) || /year\s*of\s*birth|\bYOB\b/i.test(l));
    const order = type === "aadhaar" && dobLine > 0 ? [...lines.slice(0, dobLine)].reverse() : lines;
    const name = order.map(cleanName).find((l) => looksLikeName(l) && l.split(" ").length >= 2);
    if (name) return { value: name, confidence: type === "other" ? 0.4 : 0.65 };
  }
  return null;
}

/**
 * Reads document details from OCR text.
 * @param {string} text OCR or PDF text
 * @param {{ ocrConfidence?: number, today?: string }} options ocrConfidence is 0-100
 */
export function extractFromText(text, { ocrConfidence = 90, today = todayIso() } = {}) {
  const lines = lineList(text);
  const warnings = [];
  const quality = Math.max(0.3, Math.min(1, ocrConfidence / 100));
  const detected = detectType(text);
  const type = detected.id;
  const spec = DOCUMENT_TYPES[type];
  const fields = [];
  const push = (f) => f && fields.push(f);

  const mrz = type === "passport" ? parseMrz(text) : null;
  let number = findNumber(type, text, lines);
  if (mrz?.numberValid) number = { value: mrz.number, confidence: mrz.confidence, valid: NUMBER_KINDS.passport.valid(mrz.number), kind: "passport" };
  push(field("number", spec ? NUMBER_KINDS[spec.numberKind]?.label || "Document number" : "Document number", number, { valid: number?.valid ?? null }));

  const name = mrz?.name ? { value: mrz.name, confidence: mrz.confidence } : type === "passport"
    ? (() => {
        const surname = labelledName(lines, /surname/i);
        const given = labelledName(lines, /given\s*name/i);
        return surname || given ? { value: [given?.value, surname?.value].filter(Boolean).join(" "), confidence: 0.75 } : null;
      })()
    : holderName(type, lines);
  if (type === "marriageCertificate") {
    push(field("husband", "Husband's name", labelledName(lines, /husband'?s?\s*name|name\s*of\s*(?:the\s*)?husband|bridegroom/i)));
    push(field("wife", "Wife's name", labelledName(lines, /wife'?s?\s*name|name\s*of\s*(?:the\s*)?wife|\bbride\b/i)));
  } else {
    push(field("name", "Name", name));
  }
  push(field("fatherName", "Father's name", labelledName(lines, LABELS.father)));
  if (type === "birthCertificate") push(field("motherName", "Mother's name", labelledName(lines, LABELS.mother)));

  let dob = mrz?.dob ? { value: mrz.dob, confidence: mrz.confidence } : labelledDate(lines, LABELS.dob);
  // Old PAN cards print the date of birth without a label
  if (!dob && type === "pan") dob = findDates(text)[0] ? { value: findDates(text)[0].iso, confidence: 0.65 } : null;
  if (!dob) {
    const yob = /(?:year\s*of\s*birth|\bYOB\b)\s*[:-]?\s*((?:19|20)\d{2})/i.exec(text);
    if (yob) dob = { value: yob[1], confidence: 0.8 };
  }
  if (!["bankStatement", "utilityBill", "insurance", "marriageCertificate", "vehicleRc"].includes(type)) push(field("dob", "Date of birth", dob));
  const gender = mrz?.sex ? { value: mrz.sex, confidence: mrz.confidence } : findGender(text);
  if (["aadhaar", "passport", "drivingLicence", "voterId", "birthCertificate"].includes(type)) push(field("gender", "Gender", gender));

  // Dates
  let issue = labelledDate(lines, LABELS.issue);
  let expiry = mrz?.expiry ? { value: mrz.expiry, confidence: mrz.confidence } : labelledDate(lines, LABELS.expiry);
  const period = labelled(lines, /period\s*of\s*insurance|policy\s*period|statement\s*period|period\s*(?:from)?|cover(?:age)?\s*period/i, (v) => findDates(v).length >= 1);
  if (period) {
    const dates = findDates([period.value, lines[period.line + 1] || ""].join(" "));
    if (dates.length >= 2) {
      if (type === "bankStatement") push({ key: "period", label: "Statement period", value: `${dates[0].iso} to ${dates[1].iso}`, confidence: 0.8 });
      else {
        issue ||= { value: dates[0].iso, confidence: 0.8 };
        expiry ||= { value: dates[1].iso, confidence: 0.8 };
      }
    }
  }
  if (type === "marriageCertificate") push(field("marriageDate", "Date of marriage", labelledDate(lines, /date\s*of\s*marriage/i)));
  if (type === "utilityBill") {
    push(field("dueDate", "Due date", labelledDate(lines, /due\s*date|pay\s*by/i)));
    const amount = labelled(lines, /amount\s*payable|net\s*payable|total\s*(?:amount|due)|bill\s*amount/i, (v) => /\d/.test(v));
    if (amount) push({ key: "amount", label: "Amount", value: (/[\d,]+(?:\.\d{1,2})?/.exec(amount.value) || [""])[0], confidence: amount.confidence });
    expiry = null; // a bill's due date is not when the document expires
  }
  if (type === "aadhaar" || type === "pan" || type === "voterId" || type === "birthCertificate" || type === "marksheet") expiry = null;
  // A date of birth is never the issue date
  if (issue && dob && issue.value === dob.value) issue = null;
  push(field("issueDate", "Issue date", issue));
  push(field("expiryDate", "Expiry date", expiry));

  // Type-specific extras
  if (type === "vehicleRc") {
    push(field("chassis", "Chassis number", labelled(lines, /chassis\s*(?:no|number)\.?/i, (v) => /^[A-Z0-9]{6,20}/i.test(v))));
    push(field("engine", "Engine number", labelled(lines, /engine\s*(?:no|number)\.?/i, (v) => /^[A-Z0-9]{5,20}/i.test(v))));
    push(field("maker", "Maker and model", labelled(lines, /maker(?:'?s)?\s*(?:name|class)?|model/i, (v) => /[A-Za-z]{2}/.test(v))));
    push(field("fuel", "Fuel", labelled(lines, /fuel\s*(?:type|used)?/i, (v) => /petrol|diesel|cng|electric|lpg|hybrid/i.test(v))));
    for (const f of fields) if (["chassis", "engine"].includes(f.key)) f.value = /^[A-Z0-9]+/i.exec(f.value)[0];
  }
  if (type === "bankStatement") {
    const ifsc = /\b[A-Z]{4}0[A-Z0-9]{6}\b/.exec(text.toUpperCase());
    if (ifsc) push({ key: "ifsc", label: "IFSC", value: ifsc[0], confidence: 0.85, valid: true });
  }
  if (type === "insurance") {
    const sum = labelled(lines, /sum\s*(?:insured|assured)/i, (v) => /\d/.test(v));
    if (sum) push({ key: "sumInsured", label: "Sum insured", value: (/[\d,]+(?:\.\d{1,2})?/.exec(sum.value) || [""])[0], confidence: sum.confidence });
  }
  if (type === "drivingLicence") {
    const classes = [...new Set(text.toUpperCase().match(/\b(?:LMV(?:-NT|-TR)?|MCWG|MCWOG|MCW\/?G|HMV|HGMV|TRANS|LMV-TR)\b/g) || [])];
    if (classes.length) push({ key: "vehicleClasses", label: "Vehicle classes", value: classes.join(", "), confidence: 0.8 });
  }
  if (type === "birthCertificate") push(field("placeOfBirth", "Place of birth", labelled(lines, /place\s*of\s*birth/i, (v) => /[A-Za-z]{3}/.test(v))));

  push(field("issuer", "Issued by", findIssuer(type, lines, number)));

  // Scale by how sure OCR was about the text
  for (const f of fields) f.confidence = Math.round(f.confidence * (0.6 + 0.4 * quality) * 100) / 100;

  // Warnings for the person checking the form
  const label = spec?.label || "document";
  if (!lines.length || text.replace(/\s/g, "").length < 15) warnings.push("Very little text could be read. Try a sharper, well-lit photo taken straight on.");
  else if (spec?.numberKind && !number) warnings.push(`Couldn't find the ${NUMBER_KINDS[spec.numberKind].label} on this ${label}. Please type it.`);
  if (mrz && !(mrz.numberValid && mrz.dobValid && mrz.expiryValid)) warnings.push("The passport's machine-readable lines didn't pass their check digits. Please check the number and dates.");
  warnings.push(...commonWarnings(type, fields, today));

  return {
    documentType: type,
    typeLabel: spec?.label || "Other document",
    typeConfidence: detected.confidence,
    category: categoryFor(type, text),
    title: titleFor(type, fields, text),
    fields,
    warnings,
  };
}

export function categoryFor(type, text = "") {
  if (type === "insurance") {
    if (/health|medi\s?claim|hospital/i.test(text)) return "Health";
    if (/motor|vehicle|two[\s-]?wheeler|private car|car insurance/i.test(text)) return "Vehicle";
    return "Finance";
  }
  return DOCUMENT_TYPES[type]?.category || "Others";
}

export function titleFor(type, fields, text = "") {
  const get = (key) => fields.find((f) => f.key === key)?.value;
  const first = (name) => name?.split(" ")[0];
  switch (type) {
    case "vehicleRc": return get("number") ? `Vehicle RC (${get("number")})` : "Vehicle RC";
    case "insurance": {
      const kind = categoryFor(type, text) === "Health" ? "Health" : categoryFor(type, text) === "Vehicle" ? "Motor" : /life/i.test(text) ? "Life" : "";
      return `${kind ? `${kind} ` : ""}Insurance Policy`;
    }
    case "birthCertificate": return get("name") ? `Birth Certificate – ${get("name")}` : "Birth Certificate";
    case "marriageCertificate": return get("husband") && get("wife") ? `Marriage Certificate – ${first(get("husband"))} & ${first(get("wife"))}` : "Marriage Certificate";
    case "marksheet": {
      if (/senior\s*school|class\s*(?:xii|12)|higher\s*secondary|intermediate/i.test(text)) return "Class 12 Marksheet";
      if (/secondary\s*school|class\s*(?:x|10)\b|matriculation|s\.?s\.?c/i.test(text)) return "Class 10 Marksheet";
      const degree = /(bachelor|master)[ ]+of[ ]+[a-z]+(?:[ ]+[a-z]+)?/i.exec(text);
      return degree ? `${degree[0].replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bOf\b/, "of")} Marksheet` : "Marksheet";
    }
    case "bankStatement": return get("issuer") ? `${get("issuer")} Statement` : "Bank Statement";
    case "utilityBill": {
      const kind = /electricity|power/i.test(text) ? "Electricity" : /water/i.test(text) ? "Water" : /gas/i.test(text) ? "Gas" : /broadband|internet|telephone/i.test(text) ? "Internet" : "Utility";
      return `${kind} Bill`;
    }
    case "other": return "";
    default: return DOCUMENT_TYPES[type].label;
  }
}

// Labels used when extracted values become custom fields on the form
const BUILT_IN = new Set(["number", "issueDate", "expiryDate"]);

/** Turns an extraction into what the document form needs. */
export function toSuggestion(result, engine) {
  const get = (key) => result.fields.find((f) => f.key === key);
  const conf = (key) => get(key)?.confidence ?? 0;
  const customFields = result.fields
    .filter((f) => !BUILT_IN.has(f.key) && f.value)
    .map((f) => ({ name: f.label, value: String(f.value).slice(0, 500), confidence: f.confidence }));
  const numbers = ["number", "issueDate", "expiryDate"].map(conf).filter(Boolean);
  return {
    title: result.title || null,
    category: result.category,
    number: get("number")?.value || null,
    issueDate: /^\d{4}-\d{2}-\d{2}$/.test(get("issueDate")?.value || "") ? get("issueDate").value : null,
    expiryDate: /^\d{4}-\d{2}-\d{2}$/.test(get("expiryDate")?.value || "") ? get("expiryDate").value : null,
    customFields,
    confidence: {
      overall: Math.round(((result.typeConfidence + (numbers.length ? numbers.reduce((a, b) => a + b) / numbers.length : 0)) / (numbers.length ? 2 : 1)) * 100) / 100,
      documentType: result.typeConfidence,
      title: result.title ? result.typeConfidence : 0,
      category: result.typeConfidence,
      number: conf("number"),
      issueDate: conf("issueDate"),
      expiryDate: conf("expiryDate"),
    },
    numberValid: get("number")?.valid ?? null,
    engine,
    documentType: result.documentType,
    documentTypeLabel: result.typeLabel,
    warnings: result.warnings,
  };
}

/** Warnings that apply whichever engine read the document. */
export function commonWarnings(type, fields, today = todayIso()) {
  const get = (key) => fields.find((f) => f.key === key);
  const label = DOCUMENT_TYPES[type]?.label || "document";
  const out = [];
  const number = get("number");
  if (number && number.valid === false) {
    const kind = NUMBER_KINDS[DOCUMENT_TYPES[type]?.numberKind];
    out.push(`The ${kind?.label || "number"} read from the scan (${maskNumber(number.value)}) doesn't look valid. It should be ${kind?.hint || "checked"}.`);
  }
  const issue = get("issueDate")?.value;
  const expiry = get("expiryDate")?.value;
  if (expiry && expiry < today) out.push(`This ${label} expired on ${expiry}.`);
  if (issue && expiry && expiry < issue) out.push("The expiry date read from the scan is before the issue date.");
  if (issue && issue > today) out.push("The issue date read from the scan is in the future. Please check it.");
  return out;
}

/** Re-checks a number from any source (such as the AI) against the type's format. */
export function validateNumber(type, value) {
  const kind = DOCUMENT_TYPES[type]?.numberKind;
  if (!value) return null;
  if (!kind) return { value: String(value).trim(), valid: null, kind: null };
  const checked = checkNumber(kind, value);
  return { value: checked.value, valid: checked.valid, kind };
}

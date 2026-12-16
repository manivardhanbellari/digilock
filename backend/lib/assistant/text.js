// Small text helpers shared by the assistant tools and the local engine:
// masking, fuzzy document matching and date parsing.

// Keeps the last 4 characters: "••••••1234". Short values are hidden completely.
export function mask(value) {
  const clean = String(value ?? "").replace(/\s+/g, "");
  if (!clean) return "";
  if (clean.length <= 4) return "••••";
  return "•".repeat(Math.min(clean.length - 4, 8)) + clean.slice(-4);
}

// Masks long runs of digits inside free text, such as an Aadhaar number in a custom field
// (dates such as 1990-01-31 are left alone).
const DATE_LIKE = /^(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}-\d{1,2}-\d{4})$/;
export const maskDigits = (value) =>
  String(value ?? "").replace(/\d[\d\s-]{4,}\d/g, (run) => (DATE_LIKE.test(run) ? run : mask(run.replace(/[\s-]/g, ""))));

export const words = (text) => String(text ?? "").toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [];

// Names people use in Hindi, Telugu or shorthand for documents usually saved with English titles
const ALIASES = [
  [/आधार|ఆధార్|aadhar|adhar|uidai/i, "aadhaar"],
  [/पैन|పాన్/, "pan"],
  [/पासपोर्ट|పాస్‌పోర్ట్|పాస్ పోర్ట్|పాస్పోర్ట్/, "passport"],
  [/लाइसेंस|లైసెన్స్|\bdl\b|licen[cs]e/i, "licence license driving"],
  [/जन्म|జనన|పుట్టిన/, "birth"],
  [/डिग्री|డిగ్రీ/, "degree"],
  [/बीमा|బీమా|ఇన్సూరెన్స్|इंश्योरेंस/, "insurance"],
  [/वोटर|मतदाता|ఓటర్|\bepic\b/i, "voter"],
  [/राशन|రేషన్/, "ration"],
  [/\bpuc\b|pollution|प्रदूषण|కాలుష్య/i, "puc pollution"],
  [/\brc\b|registration certificate/i, "rc registration"],
  [/\bcar\b|bike|scooter|vehicle|गाड़ी|వాహన|కారు/i, "car vehicle motor"],
  [/medical|health|mediclaim|स्वास्थ्य|ఆరోగ్య/i, "health medical mediclaim"],
  [/marksheet|mark sheet|marks memo/i, "marksheet marks"],
];

// Words in a title that say little about which document it is
const TITLE_NOISE = new Set(["card", "certificate", "document", "documents", "copy", "my", "the", "of", "and", "policy", "new", "old", "front", "back", "page", "id", "number", "details"]);

// Equal, a clear prefix, or a small typo ("pasport", "licence"/"license")
export function similar(a, b) {
  if (a === b) return true;
  const short = Math.min(a.length, b.length);
  if (short >= 4 && (a.startsWith(b) || b.startsWith(a))) return true;
  if (short < 5) return false;
  return editDistance(a, b) <= (short >= 8 ? 2 : 1);
}

function editDistance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

export function queryTerms(text) {
  const terms = new Set(words(text));
  for (const [pattern, names] of ALIASES) if (pattern.test(text)) names.split(" ").forEach((name) => terms.add(name));
  return [...terms];
}

// How well a document title matches what the person said; 0 means not at all
export function matchScore(terms, doc) {
  const titleWords = queryTerms(doc.title).filter((word) => !TITLE_NOISE.has(word));
  if (!titleWords.length) return 0;
  const hits = titleWords.filter((word) => terms.some((term) => similar(term, word))).length;
  return hits ? hits + hits / titleWords.length : 0;
}

// The best matching documents, best first. Ties are all returned.
export function findDocuments(text, docs) {
  const terms = queryTerms(text);
  const scored = docs.map((doc) => ({ doc, score: matchScore(terms, doc) })).filter((item) => item.score > 0);
  scored.sort((a, b) => b.score - a.score);
  return scored.map((item) => item.doc);
}

export function bestDocuments(text, docs) {
  const terms = queryTerms(text);
  const scored = docs.map((doc) => ({ doc, score: matchScore(terms, doc) })).filter((item) => item.score > 0);
  if (!scored.length) return [];
  const top = Math.max(...scored.map((item) => item.score));
  return scored.filter((item) => item.score >= top - 0.01).map((item) => item.doc);
}

/* Dates */

export const toDateString = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const addMonths = (date, months) => new Date(date.getFullYear(), date.getMonth() + months, Math.min(date.getDate(), 28));
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const NUMBER_WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10, fifteen: 15, thirty: 30 };
const amount = (value) => NUMBER_WORDS[value] ?? Number(value);

function validDate(year, month, day) {
  const date = new Date(year, month, day);
  return date.getMonth() === month && date.getDate() === day ? date : null;
}

// A day of the month with a month name, or with a missing year the next such date from today
function calendar(day, monthName, year, now) {
  const month = MONTHS.indexOf(monthName.slice(0, 3).toLowerCase());
  if (year) return validDate(Number(year), month, Number(day));
  const thisYear = validDate(now.getFullYear(), month, Number(day));
  if (!thisYear) return null;
  return thisYear < addDays(now, 0) ? validDate(now.getFullYear() + 1, month, Number(day)) : thisYear;
}

const DATE_PATTERNS = [
  [/\b(\d{4})-(\d{2})-(\d{2})\b/, (m) => validDate(+m[1], +m[2] - 1, +m[3])],
  [/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/, (m) => validDate(+m[3], +m[2] - 1, +m[1])], // Indian day/month/year
  [new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${MONTH},?(?: (\\d{4}))?\\b`, "i"), (m, now) => calendar(m[1], m[2], m[3], now)],
  [new RegExp(`\\b${MONTH} (\\d{1,2})(?:st|nd|rd|th)?,?(?: (\\d{4}))?\\b`, "i"), (m, now) => calendar(m[2], m[1], m[3], now)],
  [/\bday after tomorrow\b|परसों/i, (m, now) => addDays(now, 2)],
  [/\btomorrow\b|कल|రేపు/i, (m, now) => addDays(now, 1)],
  [/\btoday\b|आज|ఈరోజు/i, (m, now) => addDays(now, 0)],
  [/\bnext week\b|अगले हफ्ते|వచ్చే వారం/i, (m, now) => addDays(now, 7)],
  [/\bnext month\b|अगले महीने|వచ్చే నెల/i, (m, now) => addMonths(now, 1)],
  [/\bin (\d+|a|an|one|two|three|four|five|six|seven|ten|fifteen|thirty) (day|week|month)s?\b/i, (m, now) => {
    const n = amount(m[1].toLowerCase());
    const unit = m[2].toLowerCase();
    return unit === "month" ? addMonths(now, n) : addDays(now, unit === "week" ? n * 7 : n);
  }],
];

// The first date mentioned in the text, as YYYY-MM-DD, with the words that said it
export function parseDate(text, now = new Date()) {
  for (const [pattern, build] of DATE_PATTERNS) {
    const match = text.match(pattern);
    const date = match && build(match, now);
    if (date) return { date: toDateString(date), phrase: match[0] };
  }
  return null;
}

// "a week before it ends", "3 days before expiry": how many days before
export function parseLeadTime(text) {
  const match = text.match(/\b(\d+|a|an|one|two|three|four|five|six|seven|ten|fifteen|thirty) (day|week|month)s? (before|ahead|prior)/i);
  if (!match) return null;
  const n = amount(match[1].toLowerCase());
  return { days: n * { day: 1, week: 7, month: 30 }[match[2].toLowerCase()], phrase: match[0] };
}

export function shiftDate(date, days) {
  const [y, m, d] = date.split("-").map(Number);
  return toDateString(new Date(y, m - 1, d - days));
}

// "this month", "next 90 days", "this week", "this year": days from today to cover
export function parsePeriod(text, now = new Date(), fallback = 60) {
  const lower = text.toLowerCase();
  const next = lower.match(/\b(?:next|coming|within|in)(?: the)? (\d+) (day|week|month)s?/);
  if (next) return Number(next[1]) * { day: 1, week: 7, month: 30 }[next[2]];
  if (/this week|इस हफ्ते|ఈ వారం/.test(lower)) return 7 - now.getDay();
  if (/this month|इस महीने|ఈ నెల/.test(lower)) return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
  if (/next month|अगले महीने|వచ్చే నెల/.test(lower)) return new Date(now.getFullYear(), now.getMonth() + 2, 0).getDate() - now.getDate();
  if (/this year|इस साल|ఈ సంవత్సరం/.test(lower)) return Math.round((new Date(now.getFullYear(), 11, 31) - addDays(now, 0)) / 86_400_000);
  if (/next year|अगले साल/.test(lower)) return 365;
  return fallback;
}

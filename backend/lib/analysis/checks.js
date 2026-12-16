// Findings about a saved document and what was read from its file. Pure functions.
import { daysBetween, todayIso } from "./dates.js";
import { DOCUMENT_TYPES } from "./extract.js";
import { checkNumber, compactNumber, maskNumber, NUMBER_KINDS, sameNumber } from "./validators.js";

const ID_TYPES = new Set(["aadhaar", "pan", "passport", "drivingLicence", "voterId"]);
const EXPIRING_SOON_DAYS = 60;

const nameTokens = (name) => String(name || "").toUpperCase().replace(/[^A-Z ]/g, " ").split(/\s+/).filter(Boolean);

// "same", "similar" (initials or a missing middle name) or "different"
export function compareNames(a, b) {
  const x = nameTokens(a), y = nameTokens(b);
  if (!x.length || !y.length) return null;
  if (x.join(" ") === y.join(" ")) return "same";
  if ([...x].sort().join(" ") === [...y].sort().join(" ")) return "similar";
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  const used = new Set();
  const fits = short.every((token) => {
    const index = long.findIndex((other, i) => !used.has(i) && (other === token || (token.length === 1 && other.startsWith(token)) || (other.length === 1 && token.startsWith(other))));
    if (index >= 0) used.add(index);
    return index >= 0;
  });
  return fits ? "similar" : "different";
}

const holderOf = (fields = []) => fields.find((f) => f.key === "name")?.value;
const dobOf = (fields = []) => fields.find((f) => f.key === "dob")?.value;
const savedName = (customFields = []) => customFields.find((f) => /^(?:name|holder(?:'s)? name|holder|full name)$/i.test(f.name.trim()))?.value;

/**
 * @param {object} input
 * @param {object} input.document saved details: { id, title, category, number, issueDate, expiryDate, customFields }
 * @param {object|null} input.analysis what was read: { documentType, typeLabel, typeConfidence, fields, quality, noText }
 * @param {object[]} input.others the owner's other documents, each { id, title, number, customFields, analysis }
 */
export function computeChecks({ document, analysis, others = [], today = todayIso() }) {
  const checks = [];
  const add = (id, severity, title, detail) => checks.push({ id, severity, title, detail });
  const type = analysis?.documentType;
  const spec = DOCUMENT_TYPES[type];
  const fields = analysis?.fields || [];
  const read = (key) => fields.find((f) => f.key === key);

  // Format of the saved number, judged by the type found on the scan
  const kind = spec?.numberKind;
  if (kind && document.number) {
    const { valid } = checkNumber(kind, document.number);
    if (valid) add("number-format", "success", `${NUMBER_KINDS[kind].label} format is valid`, kind === "aadhaar" ? "The check digit is correct." : "");
    else add("number-format", "warning", `The saved number doesn't look like a valid ${NUMBER_KINDS[kind].label}`, `It should be ${NUMBER_KINDS[kind].hint}.`);
  }
  if (read("number")?.valid === false) add("scan-number-format", "warning", "The number on the scan didn't pass the format check", "It may have been misread. Compare it with the document.");

  // Expiry
  const expiry = document.expiryDate || read("expiryDate")?.value;
  if (expiry && /^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
    const days = daysBetween(today, expiry);
    if (days < 0) add("expiry", "danger", `Expired ${-days} day${days === -1 ? "" : "s"} ago`, `It expired on ${expiry}. Renew it and upload the new copy.`);
    else if (days <= EXPIRING_SOON_DAYS) add("expiry", "warning", `Expires in ${days} day${days === 1 ? "" : "s"}`, `It expires on ${expiry}. Start the renewal now.`);
    if (!document.expiryDate && read("expiryDate")) add("expiry-missing", "info", "The scan shows an expiry date you haven't saved", `Add ${expiry} as the expiry date to get renewal reminders.`);
  }

  // Saved details against the scan
  const scanned = read("number")?.value;
  if (scanned && document.number) {
    if (sameNumber(scanned, document.number)) add("number-match", "success", "The saved number matches the scan", "");
    else add("number-mismatch", "warning", "The saved number differs from the scan", `Scan shows ${maskNumber(scanned)}, saved ${maskNumber(document.number)}. One of them may have a typo.`);
  }
  for (const [key, label] of [["issueDate", "issue date"], ["expiryDate", "expiry date"]]) {
    const value = read(key)?.value;
    if (value && document[key] && value !== document[key]) add(`${key}-mismatch`, "warning", `The saved ${label} differs from the scan`, `Scan shows ${value}, saved ${document[key]}.`);
  }
  const name = holderOf(fields) || savedName(document.customFields);
  const saved = savedName(document.customFields);
  if (holderOf(fields) && saved && compareNames(holderOf(fields), saved) === "different") {
    add("name-mismatch-self", "warning", "The saved name differs from the scan", `Scan shows "${holderOf(fields)}", saved "${saved}".`);
  }
  if (spec && analysis.typeConfidence >= 0.6 && document.category !== spec.category && !(type === "insurance")) {
    add("category", "info", `This looks like a ${spec.label}`, `It's filed under ${document.category}. ${spec.label}s usually go under ${spec.category}.`);
  }

  // Against the owner's other documents
  const myNumbers = [document.number, scanned].filter(Boolean).map(compactNumber);
  for (const other of others) {
    const theirs = [other.number, other.analysis?.fields?.find((f) => f.key === "number")?.value].filter(Boolean).map(compactNumber);
    if (myNumbers.some((n) => n.length >= 6 && theirs.includes(n))) {
      add(`duplicate-${other.id}`, "warning", `Possible duplicate of "${other.title}"`, "Both documents have the same number. If this is a renewed copy, consider editing the other document instead.");
    }
  }
  if (ID_TYPES.has(type)) {
    const dob = dobOf(fields);
    for (const other of others) {
      if (!ID_TYPES.has(other.analysis?.documentType)) continue;
      const theirName = holderOf(other.analysis.fields) || savedName(other.customFields);
      const result = compareNames(name, theirName);
      if (result === "different") add(`name-${other.id}`, "warning", `Name differs from your ${other.title}`, `"${name}" here, "${theirName}" there. Offices often reject applications when names don't match.`);
      else if (result === "similar") add(`name-${other.id}`, "info", `Name is written differently on your ${other.title}`, `"${name}" here, "${theirName}" there. Usually fine, but some offices ask for an exact match.`);
      const theirDob = dobOf(other.analysis.fields);
      if (dob && theirDob && /^\d{4}-/.test(dob) && /^\d{4}-/.test(theirDob) && dob !== theirDob) {
        add(`dob-${other.id}`, "warning", `Date of birth differs from your ${other.title}`, `${dob} here, ${theirDob} there. Get one of them corrected before applying for a passport or loan.`);
      }
    }
  }

  // Readability
  const q = analysis?.quality;
  if (q && Math.min(q.width, q.height) < 500) add("quality-size", "info", "The image is small", `It is ${q.width}×${q.height} pixels. Officials may ask for a clearer copy.`);
  if (q && q.sharpness < 40) add("quality-blur", "warning", "The image looks blurry", "Upload a sharper photo so the details can be read.");
  if (q && q.brightness < 60) add("quality-dark", "info", "The image is dark", "A brighter photo is easier to read.");
  if (analysis?.noText) add("no-text", "info", "This PDF has no readable text", "It's a scanned image, so details couldn't be read on the server. A JPG or PNG photo can be read.");

  const order = { danger: 0, warning: 1, info: 2, success: 3 };
  return checks.sort((a, b) => order[a.severity] - order[b.severity]);
}

const addMonths = (iso, months) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
};

/** Short, useful facts about this kind of document. */
export function insightsFor({ document, analysis, today = todayIso() }) {
  const type = analysis?.documentType;
  const expiry = document.expiryDate || analysis?.fields?.find((f) => f.key === "expiryDate")?.value;
  const out = [];
  if (DOCUMENT_TYPES[type]) out.push({ title: `Recognised as ${DOCUMENT_TYPES[type].label}`, detail: `${Math.round((analysis.typeConfidence || 0) * 100)}% sure, from the text on the file.` });
  switch (type) {
    case "passport":
      if (expiry) out.push({ title: `Renew by ${addMonths(expiry, -6)} for travel`, detail: "Many countries need at least 6 months of passport validity to let you in." });
      break;
    case "drivingLicence":
      out.push({ title: "Renew online on Parivahan", detail: "You can apply up to a year before it expires, and within 30 days after without a late fee." });
      break;
    case "pan":
      out.push({ title: "PAN never expires", detail: "Make sure it is linked with your Aadhaar, or it can become inoperative." });
      break;
    case "aadhaar":
      out.push({ title: "Aadhaar doesn't expire", detail: "UIDAI asks you to update your proof of identity and address every 10 years." });
      break;
    case "voterId":
      out.push({ title: "Voter ID doesn't expire", detail: "Update your address on the voters' portal if you move." });
      break;
    case "insurance":
      if (expiry) out.push({ title: `Renew before ${expiry}`, detail: "Renewing on time keeps your no-claim bonus and continuous cover." });
      break;
    case "vehicleRc":
      out.push({ title: "Keep PUC and insurance current", detail: "Driving needs a valid RC, insurance and pollution certificate." });
      break;
    default:
      break;
  }
  if (expiry && /^\d{4}-/.test(expiry) && daysBetween(today, expiry) > EXPIRING_SOON_DAYS) {
    const days = daysBetween(today, expiry);
    out.push({ title: `Valid for about ${days > 730 ? `${Math.floor(days / 365)} years` : days > 60 ? `${Math.round(days / 30)} months` : `${days} days`}`, detail: `Until ${expiry}. You'll get reminders before then.` });
  }
  return out;
}

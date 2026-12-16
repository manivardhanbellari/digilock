// Reads a file: Claude vision when allowed, otherwise OCR or the PDF text layer and rules.
import { readDocument } from "../ai.js";
import { CATEGORIES } from "../../models/index.js";
import { findDates, isoDate } from "./dates.js";
import { categoryFor, commonWarnings, DOCUMENT_TYPES, extractFromText, titleFor, validateNumber } from "./extract.js";
import { imageQuality, ocrImage, pdfText } from "./ocr.js";

export { toSuggestion } from "./extract.js";

const FIELD_LABELS = {
  number: "Document number", name: "Name", fatherName: "Father's name", motherName: "Mother's name", husband: "Husband's name",
  wife: "Wife's name", dob: "Date of birth", gender: "Gender", issueDate: "Issue date", expiryDate: "Expiry date", issuer: "Issued by",
};
const CERTAINTY = { high: 0.92, medium: 0.75, low: 0.5 };
const DATE_KEYS = new Set(["dob", "issueDate", "expiryDate"]);

// Image checks that make reading unreliable. Thresholds suit phone photos and scans.
export function qualityWarnings(quality) {
  if (!quality) return [];
  const out = [];
  if (Math.min(quality.width, quality.height) < 500) out.push(`The image is small (${quality.width}×${quality.height} pixels). A photo at least 1000 pixels wide is easier to read.`);
  if (quality.sharpness < 40) out.push("The image looks blurry. Hold the camera steady and make sure the text is in focus.");
  if (quality.brightness < 60) out.push("The image is quite dark. Try again in better light.");
  return out;
}

/** Turns Claude's answer into the same shape as the local extractor, checking every value. */
export function fromAi(answer, { today } = {}) {
  const type = DOCUMENT_TYPES[answer.documentType] ? answer.documentType : "other";
  const fields = [];
  const seen = new Set();
  (answer.fields || []).forEach((item, index) => {
    const value = String(item.value || "").trim().slice(0, 500);
    if (!value) return;
    const key = item.key === "other" ? `other${index}` : item.key;
    if (seen.has(key) || (!FIELD_LABELS[key] && item.key !== "other")) return;
    seen.add(key);
    let confidence = CERTAINTY[item.certainty] ?? 0.6;
    const out = { key, label: FIELD_LABELS[key] || String(item.label || "Detail").trim().slice(0, 60), value, confidence };
    if (key === "number") {
      const checked = validateNumber(type, value);
      out.value = checked.value;
      out.valid = checked.valid;
      if (checked.valid === false) out.confidence = Math.min(confidence, 0.4);
    } else if (DATE_KEYS.has(key)) {
      const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      const parsed = iso ? isoDate(Number(iso[1]), Number(iso[2]), Number(iso[3])) : findDates(value)[0]?.iso;
      if (!parsed && !(key === "dob" && /^(19|20)\d{2}$/.test(value))) return;
      out.value = parsed || value;
    }
    confidence = out.confidence;
    fields.push({ ...out, confidence });
  });
  const category = CATEGORIES.includes(answer.category) ? answer.category : categoryFor(type);
  return {
    documentType: type,
    typeLabel: DOCUMENT_TYPES[type]?.label || "Other document",
    typeConfidence: type === "other" ? 0.6 : 0.9,
    category,
    title: String(answer.title || "").trim().slice(0, 120) || titleFor(type, fields),
    fields,
    warnings: commonWarnings(type, fields, today),
  };
}

/**
 * Reads a file and returns the extraction plus { engine, method, quality }.
 * useAi sends the file to Claude; if that fails it falls back to reading locally.
 */
export async function analyseFile({ data, type, useAi = false }) {
  const notes = [];
  const quality = type.startsWith("image/") ? await imageQuality(data).catch(() => null) : null;
  if (useAi) {
    try {
      const result = fromAi(await readDocument(type, data));
      return { ...result, warnings: [...qualityWarnings(quality), ...result.warnings], engine: "claude", method: "vision", quality };
    } catch {
      notes.push("The AI service couldn't read this file, so it was read on this server instead.");
    }
  }
  if (type === "application/pdf") {
    const { text } = await pdfText(data);
    if (text.replace(/\s/g, "").length < 20) {
      return {
        documentType: "other", typeLabel: "Other document", typeConfidence: 0, category: "Others", title: "", fields: [],
        warnings: [...notes, "This PDF is a scanned image with no text layer, so it can't be read here. Upload a JPG or PNG photo of the document instead."],
        engine: "local", method: "pdf-text", quality, noText: true,
      };
    }
    const result = extractFromText(text, { ocrConfidence: 97 });
    return { ...result, warnings: [...notes, ...result.warnings], engine: "local", method: "pdf-text", quality };
  }
  const { text, confidence } = await ocrImage(data);
  const result = extractFromText(text, { ocrConfidence: confidence });
  return { ...result, warnings: [...notes, ...qualityWarnings(quality), ...result.warnings], engine: "local", method: "ocr", quality };
}

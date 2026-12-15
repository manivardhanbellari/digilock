import { CATEGORIES } from "../models/index.js";
import { decryptJson, encryptJson } from "./crypto.js";
import { calendarDate, fail, oneOf, text } from "./http.js";

const BUILT_IN_FIELDS = ["Document Number", "Issue Date", "Expiry Date"];

function parseCustomFields(json) {
  let fields;
  try {
    fields = JSON.parse(json || "[]");
  } catch {
    fields = null;
  }
  if (!Array.isArray(fields)) fail(400, "Custom fields are not valid");
  if (fields.length > 20) fail(400, "You can add up to 20 custom fields");

  const names = new Set(BUILT_IN_FIELDS.map((name) => name.toLowerCase()));
  return fields.map((field) => {
    const name = text(field?.name, "Custom field name", { max: 60 });
    const value = text(field?.value, "Custom field value", { max: 500 });
    if (names.has(name.toLowerCase())) fail(400, `There is already a field called "${name}"`);
    names.add(name.toLowerCase());
    return { name, value };
  });
}

// Checks the form and returns what is stored
export function parseDocument(body = {}) {
  const issueDate = calendarDate(body.issueDate, "Issue date");
  const expiryDate = body.expiryDate ? calendarDate(body.expiryDate, "Expiry date") : undefined;
  if (expiryDate && expiryDate < issueDate) fail(400, "Expiry date can't be before the issue date");
  return {
    title: text(body.title, "Title", { max: 120 }),
    category: oneOf(body.category, CATEGORIES, "category"),
    issueDate,
    expiryDate,
    secret: encryptJson({
      number: text(body.number, "Document number", { max: 80 }),
      customFields: parseCustomFields(body.customFields),
    }),
  };
}

const publicFile = (file) => (file?.id ? { name: file.name, type: file.type, size: file.size } : null);

const publicContent = (content) => ({
  title: content.title,
  category: content.category,
  issueDate: content.issueDate,
  expiryDate: content.expiryDate || null,
  ...decryptJson(content.secret),
  file: publicFile(content.file),
});

export const toPublicDocument = (doc, role = "owner") => ({
  id: doc._id,
  ownerId: doc.userId,
  role,
  ...publicContent(doc),
  versions: doc.versions.map((version) => ({ id: version._id, replacedAt: version.replacedAt, ...publicContent(version) })),
});

// Field names and values that can be shared
export function documentFields(doc) {
  const { number, customFields } = decryptJson(doc.secret);
  return {
    ...Object.fromEntries(customFields.map(({ name, value }) => [name, value])),
    "Document Number": number,
    "Issue Date": doc.issueDate,
    "Expiry Date": doc.expiryDate || "No expiry",
  };
}

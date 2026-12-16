import { binary, bool, dateTime, id, json, noContent, obj, ref, str } from "../helpers.js";

export const tag = { name: "Documents", description: "The document vault: details, files, versions and AI help" };

const owner = { owner: { schema: id(), description: "Another account's vault you have family or emergency access to. Defaults to your own." } };
const document = json(obj({ document: ref("Document") }));

export default {
  "GET /api/documents": {
    query: owner,
    summary: "List documents",
    description: "Viewing someone else's vault is recorded in their access history.",
    responses: { 200: json(obj({ documents: { type: "array", items: ref("Document") } })) },
  },
  "POST /api/documents": {
    query: owner,
    summary: "Add a document",
    description: "Needs the `add` role for someone else's vault. The file type is checked from its contents.",
    form: ref("DocumentForm"),
    responses: { 201: json(obj({ document: ref("Document") }), "Created") },
  },
  "POST /api/documents/extract": {
    limited: true,
    summary: "Read details from a scan before saving",
    description: "Reads the file on this server (text from PDFs, OCR for images) and suggests form values; nothing is saved. With AI turned on in settings and `consent=true`, the AI service reads it instead. `422` if the file can't be read.",
    form: obj({ file: str("PDF, JPG, PNG or WebP", { format: "binary" }), consent: str('"true" to allow the AI service', { enum: ["true", "false"] }) }, ["file"]),
    responses: {
      200: json(obj({ suggestion: { type: "object", description: "Suggested title, category, number, dates and custom fields, with confidence and the engine used" } })),
      422: { description: "The file couldn't be read", content: { "application/json": { schema: ref("Error") } } },
    },
  },
  "GET /api/documents/{id}": { summary: "One document", responses: { 200: document } },
  "PUT /api/documents/{id}": {
    summary: "Edit a document",
    description: "The previous details and file are kept as a version (up to 20). Leave out `file` to keep the current one. Needs the `manage` role.",
    form: ref("DocumentForm"),
    responses: { 200: document },
  },
  "DELETE /api/documents/{id}": {
    confirm: true,
    summary: "Delete a document",
    description: "Also cancels its share links and removes its files and versions.",
    responses: { 204: noContent },
  },
  "GET /api/documents/{id}/file": {
    query: { version: { schema: id(), description: "An earlier version's id" } },
    summary: "Download the file",
    responses: { 200: binary() },
  },
  "GET /api/documents/{id}/analysis": {
    summary: "What was read from the file",
    description: "Reading runs in the background after a file is saved. `status` is none, pending, done or failed; poll while pending. When done, includes the fields found, checks against the saved details and other documents, and insights.",
    responses: { 200: json(obj({ analysis: obj({ status: str(null, { enum: ["none", "pending", "done", "failed"] }), engine: { anyOf: [str(), { type: "null" }] } }) })) },
  },
  "POST /api/documents/{id}/analysis": {
    limited: true,
    summary: "Read the file again",
    description: "Needs the `manage` role. The owner may send `consent: true` to use the AI service when it is turned on.",
    body: obj({ consent: bool("Allow the AI service") }),
    responses: { 202: json(obj({ analysis: obj({ status: str(), startedAt: dateTime() }) }), "Started") },
  },
  "POST /api/documents/{id}/ask": {
    limited: true,
    summary: "Ask AI about a document",
    description: "Without a question, returns a plain-language summary.",
    body: obj({ question: str(null, { maxLength: 500 }), language: str("Answer language", { enum: ["en", "hi", "te"] }), consent: bool("Must be true") }, ["consent"]),
    responses: { 200: json(obj({ answer: str() })) },
  },
};

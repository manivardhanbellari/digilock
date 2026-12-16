// Stored analysis of saved documents: runs in the background, kept encrypted.
import { DocumentAnalysis } from "../../models/analysis.js";
import { Document } from "../../models/index.js";
import { decryptJson, encryptJson } from "../crypto.js";
import { readFile } from "../files.js";
import { computeChecks, insightsFor } from "./checks.js";
import { analyseFile } from "./index.js";
import { maskNumber } from "./validators.js";

const running = new Set();
let chain = Promise.resolve();
const quiet = process.env.NODE_ENV === "test";

async function run(documentId, { useAi }) {
  const doc = await Document.findById(documentId);
  if (!doc?.file?.id) {
    await DocumentAnalysis.deleteOne({ documentId });
    return;
  }
  const fileId = doc.file.id;
  try {
    const result = await analyseFile({ data: await readFile(doc.file), type: doc.file.type, useAi });
    const { engine, ...stored } = result;
    // The file may have been replaced while this ran; that change queued its own run
    await DocumentAnalysis.updateOne(
      { documentId, fileId },
      { status: "done", engine, secret: encryptJson(stored), error: null, analysedAt: new Date() },
    );
  } catch (error) {
    if (!quiet) console.error("Document analysis failed:", error.message);
    await DocumentAnalysis.updateOne({ documentId, fileId }, { status: "failed", error: "The file couldn't be read. Try again or upload a clearer copy." });
  }
}

/** Marks the document's analysis as pending and reads its file in the background. */
export async function queueAnalysis(doc, { useAi = false } = {}) {
  if (!doc.file?.id) {
    await DocumentAnalysis.deleteOne({ documentId: doc._id });
    return null;
  }
  const record = await DocumentAnalysis.findOneAndUpdate(
    { documentId: doc._id },
    { userId: doc.userId, fileId: doc.file.id, status: "pending", startedAt: new Date(), error: null },
    { upsert: true, returnDocument: "after" },
  );
  const key = String(doc._id);
  if (!running.has(key)) {
    running.add(key);
    // One document at a time: OCR is heavy on the CPU
    chain = chain
      .then(() => run(doc._id, { useAi }))
      .catch((error) => !quiet && console.error("Document analysis failed:", error.message))
      .finally(() => running.delete(key));
  }
  return record;
}

export const deleteAnalysis = (documentId) => DocumentAnalysis.deleteOne({ documentId });

const decode = (record) => (record?.status === "done" && record.secret ? decryptJson(record.secret) : null);

// Shows only the last four characters of any number
const maskField = (field) => (field.key === "number" ? { ...field, value: maskNumber(field.value) } : field);

/** The analysis as the API returns it, with checks worked out against the current details. */
export async function analysisView(doc, publicDoc) {
  let record = await DocumentAnalysis.findOne({ documentId: doc._id });
  if (!doc.file?.id) return { status: "none" };
  // Missing (documents saved before analysis existed), or a pending run lost in a restart
  const lost = record?.status === "pending" && !running.has(String(doc._id));
  if (!record || String(record.fileId) !== String(doc.file.id) || lost) {
    record = await queueAnalysis(doc);
  }
  const base = { status: record.status, engine: record.engine || null, analysedAt: record.analysedAt || null, startedAt: record.startedAt };
  if (record.status === "failed") return { ...base, error: record.error };
  const analysis = decode(record);
  if (!analysis) return base;

  const otherDocs = await Document.find({ userId: doc.userId, _id: { $ne: doc._id } });
  const otherAnalyses = await DocumentAnalysis.find({ documentId: { $in: otherDocs.map((d) => d._id) }, status: "done" });
  const byDoc = new Map(otherAnalyses.map((a) => [String(a.documentId), decode(a)]));
  const others = otherDocs.map((d) => {
    const { number, customFields } = decryptJson(d.secret);
    return { id: String(d._id), title: d.title, number, customFields, analysis: byDoc.get(String(d._id)) || null };
  });
  const checks = computeChecks({ document: publicDoc, analysis, others });
  const insights = insightsFor({ document: publicDoc, analysis });

  const savedFor = { number: publicDoc.number, issueDate: publicDoc.issueDate, expiryDate: publicDoc.expiryDate };
  const fields = analysis.fields.map((field) => {
    const custom = publicDoc.customFields.find((c) => c.name.trim().toLowerCase() === field.label.toLowerCase());
    const saved = field.key in savedFor ? savedFor[field.key] : custom?.value;
    const matches = saved ? (field.key === "number"
      ? saved.replace(/[\s-]/g, "").toUpperCase() === field.value.replace(/[\s-]/g, "").toUpperCase()
      : saved.trim().toLowerCase() === field.value.trim().toLowerCase()) : null;
    return { ...maskField(field), saved: saved ? (field.key === "number" ? maskNumber(saved) : saved) : null, matches };
  });
  return {
    ...base,
    documentType: analysis.documentType,
    documentTypeLabel: analysis.typeLabel,
    typeConfidence: analysis.typeConfidence,
    method: analysis.method,
    suggestedTitle: analysis.title || null,
    suggestedCategory: analysis.category,
    fields,
    warnings: analysis.warnings,
    quality: analysis.quality || null,
    checks,
    insights,
  };
}

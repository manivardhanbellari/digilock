import express from "express";
import { allows, getRole, logAccess, resolveOwner } from "../lib/access.js";
import { explainDocument, extractDocument } from "../lib/ai.js";
import { documentFields, parseDocument, toPublicDocument } from "../lib/documents.js";
import { detectFileType, readFile, receiveUpload, sendFile, storeFile } from "../lib/files.js";
import { fail, findOr404, handle, text } from "../lib/http.js";
import { requireAuth, requireRecentConfirmation } from "../middleware/auth.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import { Document, DocumentFile, LifeEvent, Share } from "../models/index.js";

const MAX_VERSIONS = 20;
const router = express.Router();
router.use(requireAuth);

// Documents the user has no role for look exactly like missing ones
const load = (needed) =>
  handle(async (req, res, next) => {
    const doc = await findOr404(Document, req.params.id, {}, "Document");
    const role = await getRole(req.user, doc.userId);
    if (!role) fail(404, "Document not found");
    if (!allows(role, needed)) fail(403, "You don't have permission to do that");
    Object.assign(req, { document: doc, role });
    next();
  });

// The owner can see when family or an emergency contact opened a document
const logIfNotOwner = (req, action) =>
  req.role !== "owner" &&
  logAccess(req, {
    ownerId: req.document.userId, documentId: req.document._id, documentTitle: req.document.title,
    viewer: `${req.user.name} (${req.user.email})`, purpose: "Family or emergency access", action,
  });

function requireAiConsent(req) {
  if (!req.user.preferences.aiEnabled) fail(403, "Turn on AI features in Settings first");
  if (String(req.body?.consent) !== "true") fail(400, "Please agree to send this document to the AI service");
}

router.get("/", handle(async (req, res) => {
  const { ownerId, role } = await resolveOwner(req, "view");
  const docs = await Document.find({ userId: ownerId }).sort({ createdAt: -1 });
  // The list holds every document's details, so family and emergency viewing is logged too
  if (role !== "owner") {
    await logAccess(req, {
      ownerId, documentTitle: "All documents", viewer: `${req.user.name} (${req.user.email})`,
      purpose: "Family or emergency access", action: "Viewed document list",
    });
  }
  res.json({ documents: docs.map((doc) => toPublicDocument(doc, role)) });
}));

router.post("/", receiveUpload, handle(async (req, res) => {
  const { ownerId, role } = await resolveOwner(req, "add");
  const doc = new Document({ userId: ownerId, ...parseDocument(req.body) });
  if (req.file) doc.file = await storeFile(ownerId, req.file);
  try {
    await doc.save();
  } catch (error) {
    if (doc.file?.id) await DocumentFile.deleteOne({ _id: doc.file.id });
    throw error;
  }
  res.status(201).json({ document: toPublicDocument(doc, role) });
}));

router.post("/extract", aiLimiter, receiveUpload, handle(async (req, res) => {
  requireAiConsent(req);
  if (!req.file) fail(400, "Please choose a file");
  res.json({ fields: await extractDocument(detectFileType(req.file.buffer), req.file.buffer) });
}));

router.get("/:id", load("view"), handle(async (req, res) => {
  await logIfNotOwner(req, "Viewed details");
  res.json({ document: toPublicDocument(req.document, req.role) });
}));

router.put("/:id", load("manage"), receiveUpload, handle(async (req, res) => {
  const doc = req.document;
  const content = parseDocument(req.body);
  if (doc.versions.length >= MAX_VERSIONS) fail(400, `A document can keep up to ${MAX_VERSIONS} earlier versions`);

  const { title, category, issueDate, expiryDate, secret, file } = doc.toObject();
  doc.versions.push({ title, category, issueDate, expiryDate, secret, file, replacedAt: new Date() });
  // undefined clears an expiry date that was removed
  doc.set({ ...content, expiryDate: content.expiryDate });
  const newFile = req.file && (await storeFile(doc.userId, req.file));
  if (newFile) doc.file = newFile;
  try {
    await doc.save();
  } catch (error) {
    if (newFile) await DocumentFile.deleteOne({ _id: newFile.id });
    throw error;
  }
  res.json({ document: toPublicDocument(doc, req.role) });
}));

router.get("/:id/file", load("view"), handle(async (req, res) => {
  const { document: doc, query } = req;
  const version = query.version ? doc.versions.id(query.version) : doc;
  if (!version) fail(404, "Version not found");
  const data = await readFile(version.file);
  await logIfNotOwner(req, "Opened file");
  sendFile(res, version.file.type, data);
}));

router.post("/:id/ask", aiLimiter, load("view"), handle(async (req, res) => {
  requireAiConsent(req);
  const doc = req.document;
  const question = text(req.body.question, "Question", { max: 500, optional: true });
  const file = doc.file?.id ? { type: doc.file.type, data: await readFile(doc.file) } : null;
  const answer = await explainDocument({
    title: doc.title, category: doc.category, fields: documentFields(doc), file, question, language: req.body.language,
  });
  await logIfNotOwner(req, "Asked AI");
  res.json({ answer });
}));

router.delete("/:id", load("manage"), requireRecentConfirmation, handle(async (req, res) => {
  const doc = req.document;
  await Share.updateMany({ documentId: doc._id, revokedAt: null }, { revokedAt: new Date() });
  // Remove files first: if the last step fails, the user can simply retry
  const files = [doc, ...doc.versions].map(({ file }) => file?.id).filter(Boolean);
  await DocumentFile.deleteMany({ _id: { $in: files } });
  // Otherwise life events keep a link to it and can't be saved again
  await LifeEvent.updateMany({ userId: doc.userId, documentIds: doc._id }, { $pull: { documentIds: doc._id } });
  await doc.deleteOne();
  res.status(204).end();
}));

export default router;

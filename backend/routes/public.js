// Pages that work without an account. Tokens arrive in request bodies, not URLs,
// so they stay out of server logs.
import express from "express";
import { logAccess } from "../lib/access.js";
import { decryptJson, hashToken } from "../lib/crypto.js";
import { documentFields } from "../lib/documents.js";
import { readFile, sendFile } from "../lib/files.js";
import { fail, handle, text } from "../lib/http.js";
import { sendMail } from "../lib/mail.js";
import { shareStatus } from "../lib/shares.js";
import { watermark } from "../lib/watermark.js";
import { publicLimiter } from "../middleware/rateLimit.js";
import { Document, Share, User } from "../models/index.js";

const router = express.Router();
router.use(publicLimiter);

async function loadShare(req) {
  const share = await Share.findOne({ tokenHash: hashToken(text(req.body.token, "Link")) });
  const doc = share && shareStatus(share) === "Active" && (await Document.findById(share.documentId));
  return doc ? { share, doc } : fail(404, "This link is not valid, has expired or was cancelled");
}

async function record(req, share, viewer, action) {
  await logAccess(req, {
    ownerId: share.ownerId, shareId: share._id, documentId: share.documentId, documentTitle: share.documentTitle,
    viewer, recipient: share.recipient, purpose: share.purpose, action, fields: share.fields,
  });
  const owner = await User.findById(share.ownerId);
  if (owner?.preferences.accessAlerts) {
    // Not awaited: the viewer shouldn't wait for the email
    sendMail(owner.email, "Your shared document was opened", `${viewer} opened "${share.documentTitle}", which you shared with ${share.recipient}.\n\nYou can cancel access at any time from Access History.`);
  }
}

// Shows what is being shared without revealing it or logging a view
router.post("/share", handle(async (req, res) => {
  const { share } = await loadShare(req);
  res.json({ recipient: share.recipient, purpose: share.purpose, expiresAt: share.expiresAt, includeFile: share.includeFile });
}));

router.post("/share/open", handle(async (req, res) => {
  const viewer = text(req.body.viewer, "Your name", { max: 100 });
  const { share, doc } = await loadShare(req);
  await record(req, share, viewer, "Viewed details");
  const all = documentFields(doc);
  res.json({
    title: doc.title,
    // A field may have been renamed or removed since it was shared
    fields: share.fields.filter((name) => name in all).map((name) => ({ name, value: all[name] })),
    file: share.includeFile && doc.file?.id ? { type: doc.file.type } : null,
  });
}));

router.post("/share/file", handle(async (req, res) => {
  const viewer = text(req.body.viewer, "Your name", { max: 100 });
  const { share, doc } = await loadShare(req);
  if (!share.includeFile) fail(404, "File not found");
  const label = `Shared with ${share.recipient} - ${viewer} - ${new Date().toISOString().slice(0, 10)}`;
  const data = await watermark(doc.file?.type, await readFile(doc.file), label);
  await record(req, share, viewer, "Opened file");
  sendFile(res, doc.file.type, data);
}));

router.post("/emergency-card", handle(async (req, res) => {
  const user = await User.findOne({ emergencyCardHash: hashToken(text(req.body.token, "Link")) });
  if (!user?.emergencyCard) fail(404, "This emergency card is not available");
  res.json({ name: user.name, card: decryptJson(user.emergencyCard) });
}));

export default router;

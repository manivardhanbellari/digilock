import { env } from "../config/env.js";
import { Document, Share } from "../models/index.js";
import { allows, getRole } from "./access.js";
import { decryptJson, encryptJson, hashToken, randomToken } from "./crypto.js";
import { documentFields } from "./documents.js";
import { fail, findOr404, integer } from "./http.js";

export const MAX_MINUTES = 90 * 24 * 60;

export const shareStatus = (share) =>
  share.revokedAt ? "Revoked" : share.expiresAt <= new Date() ? "Expired" : "Active";

export const shareLink = (share) => `${env.APP_URL}/s#${decryptJson(share.token)}`;

export async function createShare(req, { recipient, purpose, minutes }) {
  const { documentId, fields = [], includeFile } = req.body;
  const doc = await findOr404(Document, documentId, {}, "Document");
  const role = await getRole(req.user, doc.userId);
  if (!role) fail(404, "Document not found");
  if (!allows(role, "manage")) fail(403, "You don't have permission to share this document");

  const available = Object.keys(documentFields(doc));
  if (!Array.isArray(fields) || !fields.every((field) => available.includes(field))) fail(400, "Please choose valid fields");
  // Anything but true or false, such as "true", would pass the checks here and then be saved as false
  if (includeFile !== undefined && typeof includeFile !== "boolean") fail(400, "Please choose whether to share the file");
  if (includeFile && !doc.file?.id) fail(400, "This document has no file");
  if (!fields.length && !includeFile) fail(400, "Choose at least one field to share");

  const token = randomToken();
  return Share.create({
    ownerId: doc.userId,
    documentId: doc._id,
    documentTitle: doc.title,
    fields: [...new Set(fields)],
    includeFile: includeFile === true,
    recipient,
    purpose,
    expiresAt: new Date(Date.now() + integer(minutes, "Duration in minutes", 10, MAX_MINUTES) * 60_000),
    tokenHash: hashToken(token),
    token: encryptJson(token),
  });
}

export const toPublicShare = (share) => ({
  id: share._id,
  documentId: share.documentId,
  documentTitle: share.documentTitle,
  fields: share.fields,
  includeFile: share.includeFile,
  recipient: share.recipient,
  purpose: share.purpose,
  createdAt: share.createdAt,
  expiresAt: share.expiresAt,
  status: shareStatus(share),
  link: shareStatus(share) === "Active" ? shareLink(share) : null,
});

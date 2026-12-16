import { ZipArchive } from "archiver";
import { randomBytes } from "node:crypto";
import express from "express";
import QRCode from "qrcode";
import { decryptJson, encryptJson, hashToken } from "../lib/crypto.js";
import { toPublicDocument } from "../lib/documents.js";
import { readFile } from "../lib/files.js";
import { fail, findOr404, handle, text } from "../lib/http.js";
import { createTotpSecret, totpUrl, verifyTotp } from "../lib/totp.js";
import { clearSessionCookie, requireAuth, requireRecentConfirmation } from "../middleware/auth.js";
import { loginLimiter } from "../middleware/rateLimit.js";
import {
  AccessLog, ConsentRequest, Document, DocumentFile, EmailToken, EmergencyContact, FamilyLink, LifeEvent, Reminder, Session, Share, User,
} from "../models/index.js";
import { DocumentAnalysis } from "../models/analysis.js";
import { Conversation } from "../models/assistant.js";
import { Profile } from "../models/profile.js";
import { toPublicLifeEvent } from "./lifeEvents.js";
import { loadProfile } from "./profile.js";
import { newPassword, toPublicUser } from "./auth.js";

const router = express.Router();
router.use(requireAuth);

async function checkPassword(req) {
  const user = await User.findById(req.userId).select("+password");
  if (typeof req.body.password !== "string" || !(await user.comparePassword(req.body.password))) fail(400, "That password is not correct");
  return user;
}

router.patch("/preferences", handle(async (req, res) => {
  for (const key of ["accessAlerts", "reminderEmails", "aiEnabled"]) {
    if (typeof req.body[key] === "boolean") req.user.preferences[key] = req.body[key];
  }
  await req.user.save();
  res.json({ user: toPublicUser(req.user) });
}));

router.post("/password", loginLimiter, requireRecentConfirmation, handle(async (req, res) => {
  const user = await checkPassword(req);
  user.password = newPassword(req.body.newPassword);
  await user.save();
  await Session.deleteMany({ userId: user._id, _id: { $ne: req.session._id } });
  res.status(204).end();
}));

router.get("/sessions", handle(async (req, res) => {
  const sessions = await Session.find({ userId: req.userId }).sort({ lastUsedAt: -1 });
  res.json({
    sessions: sessions.map((s) => ({
      id: s._id, userAgent: s.userAgent, ip: s.ip, lastUsedAt: s.lastUsedAt, createdAt: s.createdAt, current: s._id.equals(req.session._id),
    })),
  });
}));

router.delete("/sessions", handle(async (req, res) => {
  await Session.deleteMany({ userId: req.userId, _id: { $ne: req.session._id } });
  res.status(204).end();
}));

router.delete("/sessions/:id", handle(async (req, res) => {
  const session = await findOr404(Session, req.params.id, { userId: req.userId }, "Session");
  await session.deleteOne();
  res.status(204).end();
}));

router.post("/two-factor/setup", loginLimiter, handle(async (req, res) => {
  if (req.user.twoFactor.enabled) fail(400, "Two-step login is already on");
  await checkPassword(req);
  const secret = createTotpSecret();
  await User.updateOne({ _id: req.userId }, { "twoFactor.pendingSecret": encryptJson(secret) });
  res.json({ secret, qrCode: await QRCode.toDataURL(totpUrl(secret, req.user.email)) });
}));

router.post("/two-factor/enable", loginLimiter, handle(async (req, res) => {
  const { pendingSecret } = req.user.twoFactor;
  const step = pendingSecret && typeof req.body.code === "string" && verifyTotp(decryptJson(pendingSecret), req.body.code.replace(/\s/g, ""));
  if (!step) fail(400, "That code is not correct");
  const recoveryCodes = Array.from({ length: 8 }, () => randomBytes(5).toString("hex"));
  req.user.twoFactor = { enabled: true, secret: pendingSecret, lastStep: step, recoveryHashes: recoveryCodes.map(hashToken) };
  await req.user.save();
  await Session.updateOne({ _id: req.session._id }, { confirmedAt: new Date() });
  res.json({ recoveryCodes, user: toPublicUser(req.user) });
}));

router.post("/two-factor/disable", loginLimiter, requireRecentConfirmation, handle(async (req, res) => {
  await checkPassword(req);
  req.user.twoFactor = { enabled: false, lastStep: 0, recoveryHashes: [] };
  await req.user.save();
  res.json({ user: toPublicUser(req.user) });
}));

const safeName = (name) => name.replace(/[\\/:*?"<>|\p{Cc}]/gu, "_").replace(/^\.+/, "_").slice(0, 100);

router.get("/export", requireRecentConfirmation, handle(async (req, res) => {
  const mine = { ownerId: req.userId };
  const [documents, shares, history, family, reminders, requests, lifeEvents, profile] = await Promise.all([
    Document.find({ userId: req.userId }),
    Share.find(mine).select("-token -tokenHash -__v"),
    AccessLog.find(mine).select("-__v"),
    FamilyLink.find(mine).select("-__v"),
    Reminder.find({ userId: req.userId }).select("-__v"),
    ConsentRequest.find({ requesterId: req.userId }).select("-__v"),
    LifeEvent.find({ userId: req.userId }),
    loadProfile(req.userId),
  ]);

  res.attachment("diginest-export.zip");
  const zip = new ZipArchive();
  zip.on("error", (error) => {
    console.error("Export error:", error);
    res.destroy();
  });
  zip.pipe(res);
  const emergencyCard = req.user.emergencyCard ? decryptJson(req.user.emergencyCard) : null;
  zip.append(
    JSON.stringify({ account: toPublicUser(req.user), emergencyCard, documents: documents.map((doc) => toPublicDocument(doc)), shares, history, family, reminders, requests, lifeEvents: lifeEvents.map(toPublicLifeEvent), profile: { ...profile.profile, completed: profile.completed } }, null, 2),
    { name: "data.json" },
  );
  try {
    // Versions saved without a new file share the current file, so add each file once
    const added = new Set();
    for (const doc of documents) {
      for (const { file } of [doc, ...doc.versions]) {
        if (!file?.id || added.has(String(file.id))) continue;
        added.add(String(file.id));
        zip.append(await readFile(file), { name: `files/${file.id}-${safeName(file.name)}` });
      }
    }
    await zip.finalize();
  } catch (error) {
    zip.emit("error", error);
  }
}));

router.delete("/", loginLimiter, requireRecentConfirmation, handle(async (req, res) => {
  await checkPassword(req);
  text(req.body.confirm, "Confirmation") === "DELETE" || fail(400, "Type DELETE to confirm");
  const { userId } = req;
  const owned = { ownerId: userId };
  await Promise.all([
    Share.deleteMany(owned), AccessLog.deleteMany(owned), EmergencyContact.deleteMany(owned),
    FamilyLink.deleteMany({ $or: [owned, { memberId: userId }] }),
    ConsentRequest.deleteMany({ requesterId: userId }),
    DocumentFile.deleteMany({ userId }), Document.deleteMany({ userId }), Reminder.deleteMany({ userId }), LifeEvent.deleteMany({ userId }), Profile.deleteMany({ userId }), DocumentAnalysis.deleteMany({ userId }), Conversation.deleteMany({ userId }), EmailToken.deleteMany({ userId }),
  ]);
  // Last, so a failure above leaves an account that can try again
  await User.deleteOne({ _id: userId });
  await Session.deleteMany({ userId });
  clearSessionCookie(res);
  res.status(204).end();
}));

export default router;

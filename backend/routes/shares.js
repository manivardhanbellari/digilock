import express from "express";
import { createShare, toPublicShare } from "../lib/shares.js";
import { findOr404, handle, text } from "../lib/http.js";
import { requireAuth, requireRecentConfirmation } from "../middleware/auth.js";
import { AccessLog, Share } from "../models/index.js";

const router = express.Router();
router.use(requireAuth);

router.get("/", handle(async (req, res) => {
  const shares = await Share.find({ ownerId: req.userId }).sort({ createdAt: -1 }).limit(500);
  res.json({ shares: shares.map(toPublicShare) });
}));

router.post("/", requireRecentConfirmation, handle(async (req, res) => {
  const share = await createShare(req, {
    recipient: text(req.body.recipient, "Recipient", { max: 120 }),
    purpose: text(req.body.purpose, "Purpose", { max: 300 }),
    minutes: req.body.minutes,
  });
  res.status(201).json({ share: toPublicShare(share) });
}));

router.delete("/:id", handle(async (req, res) => {
  const share = await findOr404(Share, req.params.id, { ownerId: req.userId }, "Share");
  share.revokedAt ??= new Date();
  await share.save();
  res.json({ share: toPublicShare(share) });
}));

router.get("/history", handle(async (req, res) => {
  const entries = await AccessLog.find({ ownerId: req.userId }).sort({ createdAt: -1 }).limit(500);
  res.json({
    history: entries.map((e) => ({
      id: e._id, documentTitle: e.documentTitle, viewer: e.viewer, recipient: e.recipient, purpose: e.purpose,
      action: e.action, fields: e.fields, ip: e.ip, userAgent: e.userAgent, at: e.createdAt,
    })),
  });
}));

export default router;

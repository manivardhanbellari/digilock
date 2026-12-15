import express from "express";
import { decryptJson, encryptJson } from "../lib/crypto.js";
import { calendarDate, fail, findOr404, handle, isId, oneOf, text } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { Document, LifeEvent } from "../models/index.js";

const CATEGORIES = ["identity", "education", "career", "health", "finance", "property", "family", "other"];
const IMPORTANCE = ["small", "important", "major"];
const router = express.Router();
router.use("/life-events", requireAuth);

export function toPublicLifeEvent(event) {
  const { title, description } = decryptJson(event.secret);
  return { id: event._id, title, description, date: event.date, category: event.category, importance: event.importance, documentIds: event.documentIds };
}

router.get("/life-events", handle(async (req, res) => {
  const events = await LifeEvent.find({ userId: req.userId }).sort({ date: 1 });
  res.json({ events: events.map(toPublicLifeEvent) });
}));

router.get("/life-events/:id", handle(async (req, res) => {
  const event = await findOr404(LifeEvent, req.params.id, { userId: req.userId }, "Life event");
  res.json({ event: toPublicLifeEvent(event) });
}));

// Validates the fields shared by creating and editing an event
async function eventFields(req) {
  const date = text(req.body.date, "Date");
  const documentIds = req.body.documentIds ?? [];
  if (!Array.isArray(documentIds) || documentIds.length > 20 || !documentIds.every(isId)) fail(400, "Please choose valid documents");
  const owned = await Document.find({ _id: { $in: documentIds }, userId: req.userId }).select("_id");
  if (owned.length !== new Set(documentIds).size) fail(400, "Please choose valid documents");
  return {
    date: /^(19|20)\d{2}$/.test(date) ? date : calendarDate(date, "Date"),
    category: oneOf(req.body.category, CATEGORIES, "category"),
    importance: oneOf(req.body.importance, IMPORTANCE, "importance"),
    secret: encryptJson({ title: text(req.body.title, "Title", { max: 150 }), description: text(req.body.description, "Description", { max: 2000, optional: true }) }),
    documentIds: owned.map((doc) => doc._id),
  };
}

router.post("/life-events", handle(async (req, res) => {
  const event = await LifeEvent.create({ userId: req.userId, ...(await eventFields(req)) });
  res.status(201).json({ event: toPublicLifeEvent(event) });
}));

router.put("/life-events/:id", handle(async (req, res) => {
  const event = await findOr404(LifeEvent, req.params.id, { userId: req.userId }, "Life event");
  event.set(await eventFields(req));
  await event.save();
  res.json({ event: toPublicLifeEvent(event) });
}));

router.delete("/life-events/:id", handle(async (req, res) => {
  const event = await findOr404(LifeEvent, req.params.id, { userId: req.userId }, "Life event");
  await event.deleteOne();
  res.status(204).end();
}));

export default router;

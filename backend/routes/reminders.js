import express from "express";
import { decryptJson } from "../lib/crypto.js";
import { daysUntil } from "../lib/dates.js";
import { calendarDate, fail, findOr404, handle, oneOf, text } from "../lib/http.js";
import { expiryMessage } from "../lib/reminders.js";
import { requireAuth } from "../middleware/auth.js";
import { Document, FamilyLink, LifeEvent, Reminder } from "../models/index.js";
import { toPublicLifeEvent } from "./lifeEvents.js";

export const GROUPS = ["Renewal", "Correction", "Application Deadline", "Child Vaccination", "Personal Event"];
const SHOW_WITHIN_DAYS = 90;
const router = express.Router();
router.use(["/reminders", "/search"], requireAuth);

const status = (days) => (days < 0 ? "Overdue" : days <= 7 ? "Urgent" : "Upcoming");
const toPublicReminder = (r) => ({ id: r._id, title: r.title, group: r.group, date: r.date, status: r.done ? "Completed" : status(daysUntil(r.date)), automatic: false });

async function listReminders(userId) {
  const [docs, own] = await Promise.all([
    Document.find({ userId, expiryDate: { $exists: true } }).select("title expiryDate"),
    Reminder.find({ userId }),
  ]);
  const expiries = docs
    .map((doc) => ({ doc, days: daysUntil(doc.expiryDate) }))
    .filter(({ days }) => days <= SHOW_WITHIN_DAYS)
    .map(({ doc, days }) => ({
      id: `expiry-${doc._id}`, documentId: doc._id, title: expiryMessage(doc.title, days), group: "Expiry", date: doc.expiryDate, status: status(days), automatic: true,
    }));
  const custom = own.map(toPublicReminder);
  return [...expiries, ...custom].sort((a, b) => a.date.localeCompare(b.date));
}

router.get("/reminders", handle(async (req, res) => res.json({ reminders: await listReminders(req.userId) })));

router.post("/reminders", handle(async (req, res) => {
  const reminder = await Reminder.create({
    userId: req.userId,
    title: text(req.body.title, "Title", { max: 150 }),
    group: oneOf(req.body.group, GROUPS, "category"),
    date: calendarDate(req.body.date, "Date"),
  });
  res.status(201).json({ id: reminder._id });
}));

// Marks a custom reminder done/undone and/or edits its title, group or date.
// Automatic expiry reminders follow their document and can't be edited here.
router.patch("/reminders/:id", handle(async (req, res) => {
  if (req.params.id.startsWith("expiry-")) fail(400, "Automatic reminders follow the document's expiry date. Edit the document instead.");
  const reminder = await findOr404(Reminder, req.params.id, { userId: req.userId }, "Reminder");
  const { done, title, group, date } = req.body ?? {};
  if (done === undefined && title === undefined && group === undefined && date === undefined) fail(400, "Invalid request");
  if (done !== undefined) {
    if (typeof done !== "boolean") fail(400, "Invalid request");
    reminder.done = done;
  }
  if (title !== undefined) reminder.title = text(title, "Title", { max: 150 });
  if (group !== undefined) reminder.group = oneOf(group, GROUPS, "category");
  if (date !== undefined) {
    const next = calendarDate(date, "Date");
    if (next !== reminder.date) reminder.emailed = false; // a moved reminder is emailed again when it falls due
    reminder.date = next;
  }
  await reminder.save();
  res.json({ reminder: toPublicReminder(reminder) });
}));

router.delete("/reminders/:id", handle(async (req, res) => {
  const reminder = await findOr404(Reminder, req.params.id, { userId: req.userId }, "Reminder");
  await reminder.deleteOne();
  res.status(204).end();
}));

router.get("/search", handle(async (req, res) => {
  const query = text(req.query.q, "Search", { max: 100 }).toLowerCase();
  const matches = (...values) => values.some((value) => value?.toLowerCase().includes(query));
  const [docs, family, reminders, events] = await Promise.all([
    Document.find({ userId: req.userId }),
    FamilyLink.find({ ownerId: req.userId }),
    listReminders(req.userId),
    LifeEvent.find({ userId: req.userId }),
  ]);
  // Numbers and custom fields are encrypted, so they can only be searched here
  const documents = docs.filter((doc) => {
    const { number, customFields } = decryptJson(doc.secret);
    return matches(doc.title, doc.category, number, ...customFields.flatMap(({ name, value }) => [name, value]));
  });
  res.json({
    results: [
      ...documents.map((doc) => ({ type: "Document", title: doc.title, detail: doc.category, to: `/documents/${doc._id}` })),
      ...family.filter((m) => matches(m.name, m.relation, m.memberEmail)).map((m) => ({ type: "Family", title: m.name, detail: m.relation, to: "/family" })),
      ...reminders.filter((r) => matches(r.title, r.group)).map((r) => ({ type: "Reminder", title: r.title, detail: r.date, to: "/reminders" })),
      ...events.map(toPublicLifeEvent).filter((e) => matches(e.title, e.description)).map((e) => ({ type: "Life event", title: e.title, detail: e.date, to: "/life-events" })),
    ].slice(0, 20),
  });
}));

export default router;

import { env } from "../config/env.js";
import { Document, Reminder, User } from "../models/index.js";
import { daysUntil } from "./dates.js";
import { sendMail } from "./mail.js";

const THRESHOLDS = [7, 30, 60];
const wantsEmail = async (userId) => {
  const user = await User.findById(userId);
  return user?.preferences.reminderEmails ? user : null;
};

export const expiryMessage = (title, days) =>
  days < 0 ? `${title} has expired` : days === 0 ? `${title} expires today` : `${title} expires in ${days} day${days === 1 ? "" : "s"}`;

// Emails each reminder once. Claiming it in the database first means several
// servers can run this without sending duplicates.
export async function sendDueReminders(now = new Date()) {
  for await (const doc of Document.find({ expiryDate: { $exists: true } }).cursor()) {
    const days = daysUntil(doc.expiryDate, now);
    const threshold = days >= 0 && THRESHOLDS.find((limit) => days <= limit);
    if (!threshold) continue;
    const key = `${doc.expiryDate}:${threshold}`;
    if (doc.remindersSent.includes(key)) continue;
    const user = await wantsEmail(doc.userId);
    if (!user) continue;

    const claim = await Document.updateOne({ _id: doc._id, remindersSent: { $ne: key } }, { $push: { remindersSent: key } });
    if (!claim.modifiedCount) continue;
    const sent = await sendMail(user.email, expiryMessage(doc.title, days), `${expiryMessage(doc.title, days)} (${doc.expiryDate}).\n\nOpen it: ${env.APP_URL}/documents/${doc._id}`);
    if (!sent) await Document.updateOne({ _id: doc._id }, { $pull: { remindersSent: key } });
  }

  for await (const reminder of Reminder.find({ done: false, emailed: false }).cursor()) {
    if (daysUntil(reminder.date, now) > 0) continue;
    const user = await wantsEmail(reminder.userId);
    if (!user) continue;
    const claim = await Reminder.updateOne({ _id: reminder._id, emailed: false }, { emailed: true });
    if (!claim.modifiedCount) continue;
    const sent = await sendMail(user.email, `Reminder: ${reminder.title}`, `${reminder.title} (${reminder.date})\n\n${env.APP_URL}/reminders`);
    if (!sent) await Reminder.updateOne({ _id: reminder._id }, { emailed: false });
  }
}

export function startReminderJob() {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await sendDueReminders();
    } catch (error) {
      console.error("Reminder job failed:", error);
    } finally {
      running = false;
    }
  };
  run();
  return setInterval(run, 60 * 60 * 1000);
}

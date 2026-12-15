import nodemailer from "nodemailer";
import { env } from "../config/env.js";

// Tests read messages from here instead of sending them
export const outbox = [];
const transport = env.SMTP_URL ? nodemailer.createTransport(env.SMTP_URL) : null;

// Returns whether the email was handed over. Never throws, so a mail outage
// can't break the action that triggered the message.
export async function sendMail(to, subject, body) {
  const message = { from: env.MAIL_FROM, to, subject: subject.replace(/\s+/g, " "), text: `${body}\n\nDigiNest` };
  if (process.env.NODE_ENV === "test") {
    outbox.push(message);
    return true;
  }
  if (!transport) {
    if (env.PRODUCTION) console.error("Email not sent: SMTP_URL is not set");
    else console.log(`\n[email to ${to}] ${message.subject}\n${body}\n`);
    return !env.PRODUCTION;
  }
  try {
    await transport.sendMail(message);
    return true;
  } catch (error) {
    console.error("Email failed:", error.message);
    return false;
  }
}

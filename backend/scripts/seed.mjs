// Fills the database in MONGODB_URI with a demo account to explore the app:
//   demo@diginest.local / Demo-pass-123  (and a family member, meera@diginest.local)
// Safe to run again: it replaces the demo accounts and everything they own.
// Usage: npm run db:seed   (or MONGODB_URI=mongodb://127.0.0.1:27017/other npm run db:seed)
import { readdirSync } from "node:fs";
import mongoose from "mongoose";
import sharp from "sharp";
import { env } from "../config/env.js";
import { encrypt, encryptJson, hashToken, randomToken } from "../lib/crypto.js";
import { Document, DocumentFile, EmergencyContact, FamilyLink, LifeEvent, Reminder, Share, AccessLog, User } from "../models/index.js";

if (env.PRODUCTION && !process.argv.includes("--force")) {
  console.error("Refusing to add demo accounts with NODE_ENV=production (pass --force if you really mean it).");
  process.exit(1);
}

// Load every model file, so removing the demo accounts also removes data from newer features
for (const file of readdirSync(new URL("../models/", import.meta.url)).filter((name) => name.endsWith(".js"))) {
  await import(`../models/${file}`);
}

const PASSWORD = "Demo-pass-123";
const DEMO = "demo@diginest.local";
const FAMILY = "meera@diginest.local";

const day = 86_400_000;
const isoDay = (offsetDays) => new Date(Date.now() + offsetDays * day).toISOString().slice(0, 10);

// A small specimen card image, clearly marked as not real
async function cardImage(title, lines, colour) {
  const text = lines.map((line, i) => `<text x="40" y="${150 + i * 34}" font-size="22" fill="#334155">${line}</text>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400">
    <rect width="640" height="400" rx="24" fill="#f8fafc"/>
    <rect width="640" height="84" rx="24" fill="${colour}"/><rect y="60" width="640" height="24" fill="${colour}"/>
    <text x="40" y="54" font-size="30" font-weight="700" fill="#fff" font-family="Arial, sans-serif">${title}</text>
    <g font-family="Arial, sans-serif">${text}</g>
    <rect x="470" y="130" width="130" height="160" rx="12" fill="#e2e8f0"/>
    <circle cx="535" cy="190" r="34" fill="#cbd5e1"/><rect x="490" y="235" width="90" height="40" rx="20" fill="#cbd5e1"/>
    <text x="320" y="370" font-size="20" font-weight="700" fill="#dc2626" text-anchor="middle" font-family="Arial, sans-serif" opacity="0.7">SPECIMEN - DEMO DATA, NOT A REAL DOCUMENT</text>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function removeAccount(email) {
  const user = await User.findOne({ email });
  if (!user) return;
  const id = user._id;
  for (const Model of Object.values(mongoose.models)) {
    const filters = ["userId", "ownerId", "requesterId", "memberId"].filter((path) => Model.schema.path(path)).map((path) => ({ [path]: id }));
    if (Model !== User && filters.length) await Model.deleteMany({ $or: filters });
  }
  await FamilyLink.deleteMany({ memberEmail: email });
  await EmergencyContact.deleteMany({ contactEmail: email });
  await User.deleteOne({ _id: id });
}

async function addDocument(user, { title, category, number, issueDate, expiryDate, customFields = [], image, versions = [] }) {
  const doc = new Document({ userId: user._id, title, category, issueDate, expiryDate, secret: encryptJson({ number, customFields }) });
  if (image) {
    const png = await cardImage(...image);
    const stored = await DocumentFile.create({ userId: user._id, data: encrypt(png) });
    doc.file = { id: stored._id, name: `${title.toLowerCase().replace(/\W+/g, "-")}.png`, type: "image/png", size: png.length };
  }
  for (const version of versions) {
    doc.versions.push({ title, category, issueDate: version.issueDate, expiryDate: version.expiryDate, secret: encryptJson({ number: version.number, customFields }), replacedAt: new Date(version.replacedAt) });
  }
  return doc.save();
}

await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
await Promise.all(Object.values(mongoose.models).map((Model) => Model.init()));
console.log(`Seeding ${mongoose.connection.name} at ${mongoose.connection.host}:${mongoose.connection.port}`);

await removeAccount(DEMO);
await removeAccount(FAMILY);

const demo = await User.create({ name: "Arjun Sharma", email: DEMO, password: PASSWORD, emailVerified: true });
const meera = await User.create({ name: "Meera Sharma", email: FAMILY, password: PASSWORD, emailVerified: true });

const aadhaar = await addDocument(demo, {
  title: "Aadhaar Card", category: "Identity", number: "9999 0000 1234", issueDate: "2012-08-14",
  customFields: [{ name: "Name on card", value: "Arjun Sharma" }, { name: "Date of birth", value: "1990-03-21" }],
  image: ["Aadhaar (Demo)", ["Arjun Sharma", "DOB: 21/03/1990", "9999 0000 1234"], "#ea580c"],
});
const pan = await addDocument(demo, {
  title: "PAN Card", category: "Finance", number: "ABCPS1234D", issueDate: "2010-06-02",
  customFields: [{ name: "Father's name", value: "Rakesh Sharma" }],
  image: ["Income Tax PAN (Demo)", ["ARJUN SHARMA", "ABCPS1234D", "DOB 21/03/1990"], "#1d4ed8"],
});
const passport = await addDocument(demo, {
  title: "Passport", category: "Identity", number: "Z1234567", issueDate: isoDay(-3600), expiryDate: isoDay(45),
  customFields: [{ name: "Place of issue", value: "Hyderabad" }, { name: "File number", value: "HY1067XXXX" }],
  image: ["Republic of India Passport (Demo)", ["Arjun Sharma", "No. Z1234567", `Expires ${isoDay(45)}`], "#1e3a8a"],
});
await addDocument(demo, {
  title: "Driving Licence", category: "Vehicle", number: "TS09 20150012345", issueDate: "2015-01-10", expiryDate: isoDay(5),
  customFields: [{ name: "Class of vehicle", value: "LMV, MCWG" }, { name: "RTO", value: "Hyderabad Central" }],
  image: ["Driving Licence (Demo)", ["Arjun Sharma", "TS09 20150012345", "LMV, MCWG"], "#0f766e"],
  versions: [{ number: "AP09 20150012345", issueDate: "2015-01-10", expiryDate: "2020-01-09", replacedAt: "2020-02-01" }],
});
await addDocument(demo, {
  title: "Voter ID (EPIC)", category: "Identity", number: "ABC1234567", issueDate: "2009-11-30",
  customFields: [{ name: "Assembly constituency", value: "Jubilee Hills" }],
});
const marks = await addDocument(demo, {
  title: "Class XII Marksheet", category: "Education", number: "CBSE-2008-4417823", issueDate: "2008-05-24",
  customFields: [{ name: "Board", value: "CBSE" }, { name: "Percentage", value: "89.4%" }],
});
const degree = await addDocument(demo, {
  title: "B.Tech Degree Certificate", category: "Education", number: "JNTU/2012/CSE/0457", issueDate: "2012-07-15",
  customFields: [{ name: "University", value: "JNTU Hyderabad" }],
});
await addDocument(demo, {
  title: "Health Insurance Policy", category: "Health", number: "STAR-HLT-88812345", issueDate: isoDay(-340), expiryDate: isoDay(25),
  customFields: [{ name: "Insurer", value: "Demo Health Insurance Co." }, { name: "Sum insured", value: "₹10,00,000" }, { name: "Members", value: "Arjun, Meera" }],
});
const rc = await addDocument(demo, {
  title: "Vehicle RC - Swift", category: "Vehicle", number: "TS09EZ4321", issueDate: "2019-09-12", expiryDate: "2034-09-11",
  customFields: [{ name: "Chassis number", value: "MA3XXXXXXXXX12345" }],
});
const sale = await addDocument(demo, {
  title: "Flat Sale Deed", category: "Property", number: "DOC-1234/2021", issueDate: "2021-02-18",
  customFields: [{ name: "Sub-registrar office", value: "Kukatpally" }],
});
await addDocument(demo, { title: "Marriage Certificate", category: "Family", number: "GHMC/MC/2017/88123", issueDate: "2017-12-10" });

await addDocument(meera, {
  title: "Aadhaar Card", category: "Identity", number: "9999 0000 5678", issueDate: "2013-02-01",
  image: ["Aadhaar (Demo)", ["Meera Sharma", "DOB: 05/09/1992", "9999 0000 5678"], "#ea580c"],
});

await Reminder.create([
  { userId: demo._id, title: "File income tax return (ITR)", group: "Application Deadline", date: isoDay(30) },
  { userId: demo._id, title: "Update address on Aadhaar", group: "Correction", date: isoDay(10) },
  { userId: demo._id, title: "Renew vehicle insurance", group: "Renewal", date: isoDay(-3) },
  { userId: demo._id, title: "Aarav's MMR booster", group: "Child Vaccination", date: isoDay(60) },
  { userId: demo._id, title: "Book passport renewal appointment", group: "Renewal", date: isoDay(-20), done: true, emailed: true },
]);

const event = (date, category, importance, title, description, documentIds = []) =>
  ({ userId: demo._id, date, category, importance, secret: encryptJson({ title, description }), documentIds: documentIds.map((d) => d._id) });
await LifeEvent.create([
  event("1990-03-21", "identity", "major", "Born in Hyderabad", "Birth registered with GHMC."),
  event("2008", "education", "important", "Finished Class XII", "CBSE, 89.4%.", [marks]),
  event("2010-06-02", "finance", "important", "Got PAN card", "Needed for the first bank account.", [pan]),
  event("2012-07-15", "education", "major", "Graduated B.Tech (CSE)", "JNTU Hyderabad.", [degree]),
  event("2012-09-01", "career", "major", "First job", "Joined as a software engineer.", [aadhaar]),
  event("2017-12-10", "family", "major", "Married Meera", ""),
  event("2019-09-12", "property", "important", "Bought a car", "Maruti Swift.", [rc]),
  event("2021-02-18", "property", "major", "Bought our flat", "Registered at Kukatpally SRO.", [sale]),
]);

await FamilyLink.create({ ownerId: demo._id, memberId: meera._id, memberEmail: FAMILY, name: "Meera Sharma", relation: "Spouse", role: "add", status: "Active" });
await FamilyLink.create({ ownerId: meera._id, memberId: demo._id, memberEmail: DEMO, name: "Arjun Sharma", relation: "Spouse", role: "view", status: "Active" });
await EmergencyContact.create({ ownerId: demo._id, contactEmail: FAMILY, name: "Meera Sharma", waitDays: 3 });

const cardToken = randomToken();
await User.updateOne({ _id: demo._id }, {
  emergencyCard: encryptJson({
    bloodGroup: "B+", allergies: "Penicillin", conditions: "Mild asthma", medicines: "Salbutamol inhaler as needed",
    contactName: "Meera Sharma (wife)", contactPhone: "+91 90000 00000",
  }),
  emergencyCardToken: encryptJson(cardToken),
  emergencyCardHash: hashToken(cardToken),
});

// One active share link, already opened once, so Access History has something to show
const shareToken = randomToken();
const share = await Share.create({
  ownerId: demo._id, documentId: passport._id, documentTitle: passport.title, fields: ["Document Number", "Expiry Date"], includeFile: false,
  recipient: "Demo Travels Pvt Ltd", purpose: "Visa application", expiresAt: new Date(Date.now() + 7 * day),
  tokenHash: hashToken(shareToken), token: encryptJson(shareToken),
});
await AccessLog.create({
  ownerId: demo._id, shareId: share._id, documentId: passport._id, documentTitle: passport.title, viewer: "Ravi (Demo Travels)",
  recipient: share.recipient, purpose: share.purpose, action: "Viewed details", fields: share.fields, ip: "127.0.0.1", userAgent: "Demo browser",
});

console.log(`
Demo data ready. Log in with:
  ${DEMO} / ${PASSWORD}   (Arjun: 11 documents, reminders, life events, emergency card)
  ${FAMILY} / ${PASSWORD}   (Meera: family member with "add" access to Arjun's vault)
Share link:      ${env.APP_URL}/s#${shareToken}
Emergency card:  ${env.APP_URL}/card#${cardToken}`);
await mongoose.disconnect();

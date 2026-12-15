import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";

// Set before the app is imported; dotenv never overrides existing variables.
Object.assign(process.env, { NODE_ENV: "test", ENCRYPTION_KEY: "ab".repeat(32), CLIENT_ORIGIN: "http://app.test", ANTHROPIC_API_KEY: "", TRUST_PROXY: "1" });

const { createApp } = await import("../app.js");
const { outbox } = await import("../lib/mail.js");
const { sendDueReminders } = await import("../lib/reminders.js");
const { currentStep, totpCode } = await import("../lib/totp.js");
const { watermark } = await import("../lib/watermark.js");
const models = await import("../models/index.js");

let mongo, server, base;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri("test"));
  await Promise.all(Object.values(models).filter((m) => m.init).map((m) => m.init()));
  server = await new Promise((resolve) => { const s = createApp().listen(0, () => resolve(s)); });
  base = `http://localhost:${server.address().port}/api`;
});
after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

// A browser-like client that remembers its session cookie
let clients = 0;
function client() {
  let cookie = "";
  const ip = `10.0.0.${++clients}`; // separate addresses get separate rate limits
  return async (method, path, body, headers = {}) => {
    const form = body instanceof FormData;
    const res = await fetch(base + path, {
      method,
      headers: { "X-Requested-With": "DigiNest", "X-Forwarded-For": ip, Cookie: cookie, ...(body && !form && { "Content-Type": "application/json" }), ...headers },
      body: form ? body : body && JSON.stringify(body),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const data = Buffer.from(await res.arrayBuffer());
    const json = res.headers.get("content-type")?.includes("json") ? JSON.parse(data) : null;
    return { status: res.status, body: json, data, headers: res.headers };
  };
}

const lastToken = (to) => outbox.findLast((m) => m.to === to && m.text.includes("#")).text.match(/#(\S+)/)[1];

async function newUser(name) {
  const api = client();
  const email = `${name}@test.com`;
  const { status, body } = await api("POST", "/auth/register", { name, email, password: "password-1" });
  assert.equal(status, 201);
  assert.equal((await api("POST", "/auth/verify-email", { token: lastToken(email) })).status, 204);
  return Object.assign(api, { email, id: body.user.id });
}

const inDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const picture = await sharp({ create: { width: 300, height: 200, channels: 3, background: "white" } }).png().toBuffer();

function documentForm(values = {}, file) {
  const form = new FormData();
  const all = { title: "Passport", number: "M1234567", category: "Identity", issueDate: "2020-01-01", customFields: '[{"name":"Place","value":"Hyderabad"}]', ...values };
  for (const [key, value] of Object.entries(all)) form.set(key, value);
  if (file) form.set("file", new Blob([file]), "scan.png");
  return form;
}
const addDocument = async (api, values, file, query = "") => (await api("POST", `/documents${query}`, documentForm(values, file))).body.document;

test("one-time codes match the RFC 6238 test vector", () => {
  assert.equal(totpCode("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", Math.floor(59 / 30)), "287082");
});

test("sessions: cookie is protected, header is required, logout and revoke work", async () => {
  const a = await newUser("sess");
  const other = client();
  const login = await other("POST", "/auth/login", { email: a.email, password: "password-1" });
  assert.match(login.headers.get("set-cookie"), /HttpOnly.*SameSite=Lax/i);
  assert.equal((await a("POST", "/auth/logout", null, { "X-Requested-With": "" })).status, 403);
  assert.equal((await client()("POST", "/auth/login", { email: { $ne: null }, password: "x" })).status, 400);
  assert.equal((await client()("POST", "/auth/login", { email: a.email, password: "wrong" })).status, 401);

  assert.equal((await a("GET", "/account/sessions")).body.sessions.length, 2);
  assert.equal((await a("DELETE", "/account/sessions")).status, 204);
  assert.equal((await other("GET", "/auth/me")).status, 401);
  assert.equal((await a("POST", "/auth/logout")).status, 204);
  assert.equal((await a("GET", "/auth/me")).status, 401);
});

test("repeated wrong passwords are rate limited", async () => {
  const guess = client();
  const statuses = [];
  for (let i = 0; i < 11; i++) statuses.push((await guess("POST", "/auth/login", { email: "x@test.com", password: "wrong" })).status);
  assert.deepEqual([statuses[0], statuses.at(-1)], [401, 429]);
});

test("password reset works once, ends sessions and doesn't reveal accounts", async () => {
  const a = await newUser("reset");
  const known = await client()("POST", "/auth/forgot-password", { email: a.email });
  const unknown = await client()("POST", "/auth/forgot-password", { email: "nobody@test.com" });
  assert.deepEqual([known.status, unknown.status], [204, 204]);
  while (!outbox.some((m) => m.to === a.email && m.subject.startsWith("Reset"))) await new Promise((r) => setTimeout(r, 20));
  const token = lastToken(a.email);
  assert.equal((await client()("POST", "/auth/verify-email", { token })).status, 400);
  assert.equal((await client()("POST", "/auth/reset-password", { token, password: "password-2" })).status, 204);
  assert.equal((await client()("POST", "/auth/reset-password", { token, password: "password-3" })).status, 400);
  assert.equal((await a("GET", "/auth/me")).status, 401);
  assert.equal((await client()("POST", "/auth/login", { email: a.email, password: "password-2" })).status, 200);
});

test("two-step login: codes, replay, recovery codes and confirming sensitive actions", async () => {
  const a = await newUser("totp");
  const { secret } = (await a("POST", "/account/two-factor/setup", { password: "password-1" })).body;
  const { recoveryCodes } = (await a("POST", "/account/two-factor/enable", { code: totpCode(secret) })).body;
  assert.equal(recoveryCodes.length, 8);

  const b = client();
  const login = (code) => b("POST", "/auth/login", { email: a.email, password: "password-1", code });
  assert.deepEqual((await login()).body, { twoFactorRequired: true });
  assert.equal((await b("GET", "/auth/me")).status, 401);
  assert.equal((await login(totpCode(secret))).status, 401, "the code used to enable can't be replayed");
  assert.equal((await login(recoveryCodes[0])).status, 200);
  assert.equal((await login(recoveryCodes[0])).status, 401);

  const doc = await addDocument(b);
  await models.Session.updateMany({ userId: a.id }, { confirmedAt: new Date(0) });
  assert.equal((await b("DELETE", `/documents/${doc.id}`)).body.code, "CONFIRM_REQUIRED");
  assert.equal((await b("POST", "/auth/confirm", { code: totpCode(secret, currentStep() + 1) })).status, 204);
  assert.equal((await b("DELETE", `/documents/${doc.id}`)).status, 204);
});

test("documents: encrypted at rest, edited with history, validated, private", async () => {
  const a = await newUser("docs");
  const b = await newUser("stranger");
  const doc = await addDocument(a, {}, picture);
  assert.equal(doc.number, "M1234567");

  const stored = await models.Document.findById(doc.id).lean();
  assert.ok(!JSON.stringify(stored).includes("M1234567") && !JSON.stringify(stored).includes("Hyderabad"));
  const file = await models.DocumentFile.findById(stored.file.id).lean();
  assert.ok(!Buffer.from(file.data.buffer).includes(picture.subarray(0, 16)));
  assert.deepEqual((await a("GET", `/documents/${doc.id}/file`)).data, picture);

  const edited = (await a("PUT", `/documents/${doc.id}`, documentForm({ number: "NEW1" }, "%PDF-1.4"))).body.document;
  assert.equal(edited.number, "NEW1");
  assert.equal(edited.versions[0].number, "M1234567");
  assert.deepEqual((await a("GET", `/documents/${doc.id}/file?version=${edited.versions[0].id}`)).data, picture);

  for (const [method, path, body] of [["GET", ""], ["GET", "/file"], ["PUT", "", documentForm()], ["DELETE", ""]]) {
    assert.equal((await b(method, `/documents/${doc.id}${path}`, body)).status, 404);
  }
  assert.equal((await b("GET", `/documents?owner=${a.id}`)).status, 404);

  for (const bad of [{ issueDate: "2020-02-31" }, { expiryDate: "2019-01-01" }, { category: "X" }, { title: " " }, { customFields: "{" }, { customFields: '[{"name":"issue date","value":"x"}]' }]) {
    assert.equal((await a("POST", "/documents", documentForm(bad))).status, 400);
  }
  assert.equal((await a("POST", "/documents", documentForm({}, "<script>"))).status, 400);
  assert.equal((await a("POST", "/documents", documentForm({}, Buffer.alloc(11 * 1048576)))).status, 400);

  await a("DELETE", `/documents/${doc.id}`);
  assert.equal(await models.DocumentFile.countDocuments({ userId: a.id }), 0);
});

test("shares reveal only chosen fields, are logged, watermarked and can be cancelled", async () => {
  const a = await newUser("sharer");
  const doc = await addDocument(a, {}, picture);
  const make = async (extra) => (await a("POST", "/shares", { documentId: doc.id, fields: ["Place"], recipient: "Bank", purpose: "KYC", minutes: 60, ...extra }));
  assert.equal((await make({ fields: ["Secret"] })).status, 400);
  assert.equal((await make({ minutes: 1e9 })).status, 400);

  const share = (await make()).body.share;
  const token = share.link.split("#")[1];
  const guest = client();
  const info = await guest("POST", "/public/share", { token });
  assert.ok(!JSON.stringify(info.body).includes("Hyderabad"));
  assert.equal((await guest("POST", "/public/share/open", { token })).status, 400, "viewer name is required");
  const opened = await guest("POST", "/public/share/open", { token, viewer: "Ravi" });
  assert.deepEqual(opened.body, { title: "Passport", fields: [{ name: "Place", value: "Hyderabad" }], file: null });
  assert.equal((await guest("POST", "/public/share/file", { token, viewer: "Ravi" })).status, 404, "file was not shared");

  const [entry] = (await a("GET", "/shares/history")).body.history;
  assert.deepEqual([entry.viewer, entry.recipient, entry.purpose], ["Ravi", "Bank", "KYC"]);
  assert.ok(outbox.some((m) => m.to === a.email && m.text.includes("Ravi")));

  const withFile = (await make({ includeFile: true, fields: [] })).body.share.link.split("#")[1];
  const file = await guest("POST", "/public/share/file", { token: withFile, viewer: "Ravi" });
  assert.equal(file.status, 200);
  assert.notDeepEqual(file.data, picture);

  await a("DELETE", `/shares/${share.id}`);
  assert.equal((await guest("POST", "/public/share/open", { token, viewer: "Ravi" })).status, 404);
  await models.Share.updateMany({}, { expiresAt: new Date(0) });
  assert.equal((await guest("POST", "/public/share", { token: withFile })).status, 404);
});

test("watermarks PDFs with any script and refuses unreadable ones", async () => {
  const pdf = await PDFDocument.create();
  pdf.addPage([300, 400]);
  const original = Buffer.from(await pdf.save());
  const marked = await watermark("application/pdf", original, "రవి <&> Bank");
  assert.ok(marked.length > original.length);
  await assert.rejects(watermark("application/pdf", Buffer.from("%PDF-1.4"), "x"), { status: 422 });
});

test("consent requests: only the addressed person can answer, once", async () => {
  const [bank, owner, other] = [await newUser("bank"), await newUser("consentowner"), await newUser("nosy")];
  const doc = await addDocument(owner);
  const ask = { email: owner.email, organization: "Bank", document: "Passport", fields: "Place", purpose: "Loan", minutes: 60 };
  const { id } = (await bank("POST", "/requests", ask)).body.request;
  const approve = { documentId: doc.id, fields: ["Place"] };
  assert.equal((await other("POST", `/requests/${id}/approve`, approve)).status, 404);
  const foreign = await addDocument(other);
  assert.equal((await owner("POST", `/requests/${id}/approve`, { ...approve, documentId: foreign.id })).status, 404);
  assert.equal((await owner("POST", `/requests/${id}/approve`, approve)).status, 200);
  assert.equal((await owner("POST", `/requests/${id}/reject`)).status, 404);
  const [sent] = (await bank("GET", "/requests")).body.sent;
  assert.equal(sent.status, "Approved");
  assert.ok(sent.share.link);
});

test("family roles limit what members can do and removal ends access", async () => {
  const [parent, child, other] = [await newUser("parent"), await newUser("child"), await newUser("cousin")];
  const doc = await addDocument(parent);
  const { id } = (await parent("POST", "/family", { email: child.email, name: "Child", relation: "Child", role: "view" })).body.member;
  assert.equal((await child("GET", `/documents/${doc.id}`)).status, 404, "not before accepting");
  assert.equal((await other("POST", `/family/${id}/accept`)).status, 404);
  assert.equal((await child("POST", `/family/${id}/accept`)).status, 204);

  const asParent = `/documents?owner=${parent.id}`;
  assert.equal((await child("GET", asParent)).body.documents.length, 1);
  assert.equal((await child("GET", `/documents/${doc.id}`)).status, 200);
  assert.equal((await child("POST", asParent, documentForm())).status, 403);
  assert.equal((await child("PATCH", `/family/${id}`, { role: "manage" })).status, 404, "can't promote themselves");
  await parent("PATCH", `/family/${id}`, { role: "add" });
  assert.equal((await child("POST", asParent, documentForm())).status, 201);
  assert.equal((await child("DELETE", `/documents/${doc.id}`)).status, 403);
  assert.equal((await child("POST", "/shares", { documentId: doc.id, fields: ["Place"], recipient: "X", purpose: "Y", minutes: 60 })).status, 403);
  assert.ok((await parent("GET", "/shares/history")).body.history.some((h) => h.viewer.includes(child.email)));

  await parent("DELETE", `/family/${id}`);
  assert.equal((await child("GET", `/documents/${doc.id}`)).status, 404);
});

test("unverified accounts can't see or answer invitations", async () => {
  const parent = await newUser("inviter");
  const api = client();
  await api("POST", "/auth/register", { name: "Imposter", email: "victim@test.com", password: "password-1" });
  const { id } = (await parent("POST", "/family", { email: "victim@test.com", name: "V", relation: "Son", role: "manage" })).body.member;
  assert.equal((await api("GET", "/family")).body.invitations.length, 0);
  assert.equal((await api("POST", `/family/${id}/accept`)).body.code, "EMAIL_NOT_VERIFIED");
  assert.equal((await api("DELETE", `/family/${id}`)).status, 404);
});

test("emergency access opens only after the wait and can be refused", async () => {
  const [owner, friend] = [await newUser("emowner"), await newUser("friend")];
  const doc = await addDocument(owner);
  const { id } = (await owner("POST", "/emergency/contacts", { email: friend.email, name: "Friend", waitDays: 7 })).body;
  const open = () => models.EmergencyContact.updateOne({ _id: id }, { opensAt: new Date(0) });
  const view = async () => (await friend("GET", `/documents/${doc.id}`)).status;

  assert.equal((await friend("POST", `/emergency/contacts/${id}/request`)).status, 200);
  assert.equal(await view(), 404);
  await open();
  assert.equal(await view(), 200);
  assert.equal((await friend("DELETE", `/documents/${doc.id}`)).status, 403);
  await owner("POST", `/emergency/contacts/${id}/refuse`);
  assert.equal(await view(), 404);

  const card = (await owner("PUT", "/emergency/card", { bloodGroup: "O+", public: true })).body;
  const token = card.cardLink.split("#")[1];
  assert.equal((await client()("POST", "/public/emergency-card", { token })).body.card.bloodGroup, "O+");
  await owner("PUT", "/emergency/card", { bloodGroup: "O+", public: false });
  assert.equal((await client()("POST", "/public/emergency-card", { token })).status, 404);
});

test("expiry reminders are listed and emailed once per threshold", async () => {
  const a = await newUser("remind");
  await addDocument(a, { title: "Licence", expiryDate: inDays(25) });
  await addDocument(a, { title: "Far away", expiryDate: inDays(400) });
  await a("POST", "/reminders", { title: "Renew visa", group: "Renewal", date: inDays(0) });
  assert.deepEqual((await a("GET", "/reminders")).body.reminders.map((r) => r.title), ["Renew visa", "Licence expires in 25 days"]);

  const mails = () => outbox.filter((m) => m.to === a.email && /Licence|visa/.test(m.subject)).length;
  await sendDueReminders();
  await sendDueReminders();
  assert.equal(mails(), 2);
  await sendDueReminders(new Date(Date.now() + 20 * 86400000));
  assert.equal(mails(), 3);
});

test("search covers encrypted details but only the user's own", async () => {
  const a = await newUser("searcher");
  await addDocument(a, { number: "UNIQUE99" });
  assert.equal((await a("GET", "/search?q=unique99")).body.results.length, 1);
  assert.equal((await (await newUser("searcher2"))("GET", "/search?q=unique99")).body.results.length, 0);
});

test("AI needs the setting, consent and a configured server", async () => {
  const a = await newUser("ai");
  const doc = await addDocument(a);
  assert.equal((await a("POST", `/documents/${doc.id}/ask`, { consent: true })).status, 403);
  await a("PATCH", "/account/preferences", { aiEnabled: true });
  assert.equal((await a("POST", `/documents/${doc.id}/ask`, {})).status, 400);
  assert.equal((await a("POST", `/documents/${doc.id}/ask`, { consent: true })).status, 503);
});

test("life events are private, encrypted and searchable", async () => {
  const a = await newUser("events");
  const b = await newUser("events-other");
  const event = { title: "Graduation day", description: "", date: "2020", category: "education", importance: "major", documentIds: [] };
  const created = await a("POST", "/life-events", event);
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const saved = created.body.event;
  const list = await a("GET", "/life-events");
  assert.equal(list.status, 200, JSON.stringify(list.body));
  assert.equal(list.body.events[0].title, "Graduation day");
  assert.ok(!JSON.stringify(await models.LifeEvent.findById(saved.id)).includes("Graduation"));
  assert.equal((await b("GET", "/life-events")).body.events.length, 0);
  assert.equal((await b("DELETE", `/life-events/${saved.id}`)).status, 404);
  assert.equal((await a("GET", "/search?q=graduation")).body.results[0].type, "Life event");
  assert.equal((await a("POST", "/life-events", { ...event, date: "soon" })).status, 400);
  assert.equal((await a("POST", "/life-events", { ...event, documentIds: ["0123456789abcdef01234567"] })).status, 400);
  assert.equal((await a("DELETE", `/life-events/${saved.id}`)).status, 204);
});

test("export contains files; deletion removes everything", async () => {
  const a = await newUser("leaver");
  await addDocument(a, {}, picture);
  const zip = await a("GET", "/account/export");
  assert.equal(zip.data.subarray(0, 2).toString(), "PK");
  assert.ok(zip.data.includes("scan.png") && zip.data.includes("data.json"));
  assert.equal((await a("DELETE", "/account", { password: "wrong", confirm: "DELETE" })).status, 400);
  assert.equal((await a("DELETE", "/account", { password: "password-1", confirm: "DELETE" })).status, 204);
  for (const Model of [models.Document, models.DocumentFile, models.Session]) assert.equal(await Model.countDocuments({ userId: a.id }), 0);
  assert.equal(await models.User.countDocuments({ _id: a.id }), 0);
});

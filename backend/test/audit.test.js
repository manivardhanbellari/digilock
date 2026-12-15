import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import sharp from "sharp";

// Set before the app is imported; dotenv never overrides existing variables.
Object.assign(process.env, { NODE_ENV: "test", ENCRYPTION_KEY: "ab".repeat(32), CLIENT_ORIGIN: "http://app.test", ANTHROPIC_API_KEY: "", TRUST_PROXY: "1" });

const { createApp } = await import("../app.js");
const { outbox } = await import("../lib/mail.js");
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
  const ip = `10.0.2.${++clients}`;
  return async (method, path, body, headers = {}) => {
    const form = body instanceof FormData;
    const raw = typeof body === "string";
    const res = await fetch(base + path, {
      method,
      headers: { "X-Requested-With": "DigiNest", "X-Forwarded-For": ip, Cookie: cookie, ...(body && !form && { "Content-Type": "application/json" }), ...headers },
      body: form || raw ? body : body && JSON.stringify(body),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const data = Buffer.from(await res.arrayBuffer());
    const json = res.headers.get("content-type")?.includes("json") ? JSON.parse(data) : null;
    return { status: res.status, body: json, data };
  };
}

const lastToken = (to) => outbox.findLast((m) => m.to === to && m.text.includes("#")).text.match(/#(\S+)/)[1];

async function newUser(name) {
  const api = client();
  const email = `${name}@audit.test`;
  const { status, body } = await api("POST", "/auth/register", { name, email, password: "password-1" });
  assert.equal(status, 201);
  assert.equal((await api("POST", "/auth/verify-email", { token: lastToken(email) })).status, 204);
  return Object.assign(api, { email, id: body.user.id });
}

const picture = await sharp({ create: { width: 60, height: 40, channels: 3, background: "white" } }).png().toBuffer();

function documentForm(values = {}, file) {
  const form = new FormData();
  const all = { title: "Passport", number: "M1234567", category: "Identity", issueDate: "2020-01-01", customFields: '[{"name":"Place","value":"Hyderabad"}]', ...values };
  for (const [key, value] of Object.entries(all)) form.set(key, value);
  if (file) form.set("file", new Blob([file]), "scan.png");
  return form;
}
const addDocument = async (api, values, file) => (await api("POST", "/documents", documentForm(values, file))).body.document;

test("malformed ids, query strings and bodies get 4xx, never 500", async () => {
  const a = await newUser("fuzz");
  const doc = await addDocument(a, {}, picture);
  const ids = ["nope", "0123456789abcdef01234567", "%24ne", "123456789012"];
  const probes = [
    ["GET", `/documents/${doc.id}/file?version=nope`],
    ["GET", `/documents/${doc.id}/file?version[$ne]=x`],
    ["GET", `/documents/${doc.id}/file?version=a&version=b`],
    ["GET", `/documents/${doc.id}/file?version=0123456789abcdef01234567`],
    ["GET", "/documents?owner[$ne]=x"],
    ["GET", "/documents?owner=a&owner=b"],
    ["GET", "/search?q[$ne]=x"],
    ["GET", "/search"],
    ["POST", "/shares", { documentId: { $ne: null }, fields: ["Place"], recipient: "R", purpose: "P", minutes: 60 }],
    ["POST", "/shares", { documentId: doc.id, fields: "Place", recipient: "R", purpose: "P", minutes: 60 }],
    ["POST", "/shares", { documentId: doc.id, fields: [{}], recipient: "R", purpose: "P", minutes: 60 }],
    ["POST", "/shares", { documentId: doc.id, fields: ["Place"], recipient: ["R"], purpose: "P", minutes: "x" }],
    ["POST", "/shares", "[]"],
    ["POST", "/shares", "{bad json"],
    ["POST", "/documents", "{}"],
    ["PUT", `/documents/${doc.id}`, "{}"],
    ["POST", "/requests", { email: ["x@y.z"], organization: "O", document: "D", fields: "F", purpose: "P", minutes: 60 }],
    ["POST", "/family", { email: "kin@audit.test", name: { a: 1 }, relation: "R", role: "view" }],
    ["POST", "/family", { email: "kin@audit.test", name: "N", relation: "R", role: ["view"] }],
    ["POST", "/emergency/contacts", { email: "sos@audit.test", name: "N", waitDays: "lots" }],
    ["PUT", "/emergency/card", { bloodGroup: { $gt: "" } }],
    ["PATCH", "/account/preferences", "[]"],
    ["POST", "/account/password", { password: { $ne: 1 }, newPassword: "password-2" }],
    ["POST", "/account/two-factor/enable", { code: { $ne: 1 } }],
    ["POST", "/auth/confirm", { code: ["123456"] }],
    ["POST", "/auth/login", { email: "fuzz@audit.test", password: "password-1", code: { $ne: 1 } }],
    ["POST", "/auth/verify-email", { token: { $ne: null } }],
    ["POST", "/auth/reset-password", { token: ["x"], password: "password-9" }],
    ["POST", "/public/share", { token: { $ne: null } }],
    ["POST", "/public/share/open", { token: "x", viewer: ["v"] }],
    ["POST", "/public/emergency-card", { token: { $gt: "" } }],
    ["POST", `/documents/${doc.id}/ask`, { consent: true, language: "constructor" }],
    ...ids.flatMap((id) => [
      ["GET", `/documents/${id}`], ["GET", `/documents/${id}/file`], ["PUT", `/documents/${id}`, documentForm()], ["DELETE", `/documents/${id}`],
      ["DELETE", `/shares/${id}`], ["DELETE", `/account/sessions/${id}`],
      ["DELETE", `/requests/${id}`], ["POST", `/requests/${id}/approve`, { documentId: id }], ["POST", `/requests/${id}/reject`],
      ["PATCH", `/family/${id}`, { role: "view" }], ["POST", `/family/${id}/accept`], ["DELETE", `/family/${id}`],
      ["DELETE", `/emergency/contacts/${id}`], ["POST", `/emergency/contacts/${id}/request`], ["POST", `/emergency/contacts/${id}/refuse`],
      ["PATCH", `/reminders/${id}`, { done: true }], ["DELETE", `/reminders/${id}`], ["DELETE", `/life-events/${id}`],
    ]),
  ];
  for (const [method, path, body] of probes) {
    const { status, body: reply } = await a(method, path, body);
    assert.ok(status < 500, `${method} ${path} ${JSON.stringify(body)} -> ${status} ${JSON.stringify(reply)}`);
  }
});

test("a share's includeFile must be a real boolean", async () => {
  const a = await newUser("boolshare");
  const doc = await addDocument(a, {}, picture);
  const make = (extra) => a("POST", "/shares", { documentId: doc.id, fields: [], recipient: "Bank", purpose: "KYC", minutes: 60, ...extra });
  assert.equal((await make({ includeFile: "true" })).status, 400, "a string would have made a share with nothing in it");
  assert.equal((await make({ includeFile: 1, fields: ["Place"] })).status, 400);
  assert.equal((await make({ includeFile: true })).status, 201);
  assert.equal((await make({ fields: ["Place"] })).body.share.includeFile, false);
  assert.equal(await models.Share.countDocuments({ ownerId: a.id, includeFile: false, fields: { $size: 0 } }), 0);
});

test("family and emergency viewers listing all documents are logged", async () => {
  const [owner, kin] = [await newUser("listowner"), await newUser("listkin")];
  await addDocument(owner);
  const { id } = (await owner("POST", "/family", { email: kin.email, name: "Kin", relation: "Sister", role: "view" })).body.member;
  await kin("POST", `/family/${id}/accept`);
  assert.equal((await owner("GET", "/documents")).status, 200);
  assert.equal((await owner("GET", "/shares/history")).body.history.length, 0, "the owner's own visits are not logged");
  assert.equal((await kin("GET", `/documents?owner=${owner.id}`)).body.documents.length, 1);
  const [entry] = (await owner("GET", "/shares/history")).body.history;
  assert.equal(entry.action, "Viewed document list");
  assert.ok(entry.viewer.includes(kin.email));
});

test("deleting a document unlinks it from life events, which can still be saved", async () => {
  const a = await newUser("unlink");
  const [keep, gone] = [await addDocument(a, { title: "Keep" }), await addDocument(a, { title: "Gone" })];
  const event = { title: "Moved city", description: "", date: "2021", category: "property", importance: "major", documentIds: [keep.id, gone.id] };
  const { id } = (await a("POST", "/life-events", event)).body.event;
  assert.equal((await a("DELETE", `/documents/${gone.id}`)).status, 204);
  const [listed] = (await a("GET", "/life-events")).body.events;
  assert.deepEqual(listed.documentIds, [keep.id]);
  assert.equal((await a("POST", "/life-events", { ...event, documentIds: listed.documentIds })).status, 201);
  assert.equal((await models.LifeEvent.findById(id)).documentIds.length, 1);
});

test("export adds a file kept by several versions only once", async () => {
  const a = await newUser("exportonce");
  const doc = await addDocument(a, {}, picture);
  await a("PUT", `/documents/${doc.id}`, documentForm({ number: "N2" }));
  await a("PUT", `/documents/${doc.id}`, documentForm({ number: "N3" }));
  const zip = (await a("GET", "/account/export")).data;
  const entries = zip.toString("latin1").split("PK\x01\x02").length - 1; // central directory records
  assert.equal(entries, 2, "data.json and one file");
});

test("unknown API paths get 404 whether or not you're logged in", async () => {
  const guest = client();
  assert.equal((await guest("GET", "/no-such-thing")).status, 404);
  assert.equal((await guest("GET", "/reminders")).status, 401);
  assert.equal((await guest("GET", "/family")).status, 401);
  const user = await newUser("pathfinder");
  assert.equal((await user("GET", "/no-such-thing")).status, 404);
  assert.equal((await user("GET", "/reminders")).status, 200);
});

test("logging in to an unknown email still checks a password hash", async () => {
  const bcrypt = (await import("bcryptjs")).default;
  const original = bcrypt.compare;
  let compared = 0;
  bcrypt.compare = (...args) => { compared++; return original(...args); };
  try {
    const res = await client()("POST", "/auth/login", { email: "nobody@audit.test", password: "whatever-123" });
    assert.equal(res.status, 401);
    assert.equal(res.body.error, "Invalid email or password");
    assert.equal(compared, 1);
  } finally {
    bcrypt.compare = original;
  }
});

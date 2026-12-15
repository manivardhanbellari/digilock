import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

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
  const ip = `10.0.1.${++clients}`;
  return async (method, path, body) => {
    const form = body instanceof FormData;
    const res = await fetch(base + path, {
      method,
      headers: { "X-Requested-With": "DigiNest", "X-Forwarded-For": ip, Cookie: cookie, ...(body && !form && { "Content-Type": "application/json" }) },
      body: form ? body : body && JSON.stringify(body),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const json = res.headers.get("content-type")?.includes("json") ? await res.json() : null;
    return { status: res.status, body: json };
  };
}

const lastToken = (to) => outbox.findLast((m) => m.to === to && m.text.includes("#")).text.match(/#(\S+)/)[1];

async function newUser(name) {
  const api = client();
  const email = `${name}@test.com`;
  assert.equal((await api("POST", "/auth/register", { name, email, password: "password-1" })).status, 201);
  assert.equal((await api("POST", "/auth/verify-email", { token: lastToken(email) })).status, 204);
  return Object.assign(api, { email });
}

const inDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function documentForm(values) {
  const form = new FormData();
  for (const [key, value] of Object.entries({ number: "N1", category: "Identity", issueDate: "2020-01-01", customFields: "[]", ...values })) form.set(key, value);
  return form;
}

test("custom reminders can be edited by their owner only", async () => {
  const a = await newUser("editor");
  const b = await newUser("editor-other");
  const { id } = (await a("POST", "/reminders", { title: "Renew visa", group: "Renewal", date: inDays(30) })).body;

  const edited = await a("PATCH", `/reminders/${id}`, { title: "  Renew passport ", group: "Correction", date: inDays(3) });
  assert.equal(edited.status, 200, JSON.stringify(edited.body));
  assert.deepEqual(edited.body.reminder, { id, title: "Renew passport", group: "Correction", date: inDays(3), status: "Urgent", automatic: false });
  const [listed] = (await a("GET", "/reminders")).body.reminders;
  assert.deepEqual([listed.title, listed.group, listed.date], ["Renew passport", "Correction", inDays(3)]);

  // Only the fields sent change; done still works on its own
  assert.equal((await a("PATCH", `/reminders/${id}`, { title: "Renew passport now" })).body.reminder.group, "Correction");
  assert.equal((await a("PATCH", `/reminders/${id}`, { done: true })).body.reminder.status, "Completed");
  assert.equal((await a("PATCH", `/reminders/${id}`, { date: inDays(10) })).body.reminder.status, "Completed");

  // Moving the date means the reminder is emailed again when due
  await models.Reminder.updateOne({ _id: id }, { emailed: true });
  await a("PATCH", `/reminders/${id}`, { date: inDays(11) });
  assert.equal((await models.Reminder.findById(id)).emailed, false);

  for (const bad of [{}, { title: " " }, { title: "x".repeat(151) }, { group: "Expiry" }, { date: "2020-02-31" }, { date: "tomorrow" }, { done: "yes" }, { title: { $ne: null } }]) {
    assert.equal((await a("PATCH", `/reminders/${id}`, bad)).status, 400, JSON.stringify(bad));
  }
  assert.equal((await models.Reminder.findById(id)).title, "Renew passport now", "failed edits change nothing");

  assert.equal((await b("PATCH", `/reminders/${id}`, { title: "Mine now" })).status, 404);
  assert.equal((await a("PATCH", "/reminders/0123456789abcdef01234567", { title: "Ghost" })).status, 404);
});

test("automatic expiry reminders can't be edited", async () => {
  const a = await newUser("expiry-editor");
  assert.equal((await a("POST", "/documents", documentForm({ title: "Licence", expiryDate: inDays(20) }))).status, 201);
  const automatic = (await a("GET", "/reminders")).body.reminders.find((r) => r.automatic);
  assert.ok(automatic.id.startsWith("expiry-"));
  for (const body of [{ title: "Changed" }, { date: inDays(50) }, { done: true }]) {
    const res = await a("PATCH", `/reminders/${automatic.id}`, body);
    assert.equal(res.status, 400);
    assert.match(res.body.error, /automatic/i);
  }
});

test("life events can be edited by their owner, encrypted and validated like new ones", async () => {
  const a = await newUser("story");
  const b = await newUser("story-other");
  const event = { title: "Graduation", description: "", date: "2020", category: "education", importance: "major", documentIds: [] };
  const { id } = (await a("POST", "/life-events", event)).body.event;

  const doc = (await a("POST", "/documents", documentForm({ title: "Degree" }))).body.document;
  const foreign = (await b("POST", "/documents", documentForm({ title: "Theirs" }))).body.document;

  const changes = { title: "Graduated with honours", description: "Top of the class", date: "2020-06-15", category: "career", importance: "important", documentIds: [doc.id] };
  const edited = await a("PUT", `/life-events/${id}`, changes);
  assert.equal(edited.status, 200, JSON.stringify(edited.body));
  assert.deepEqual(edited.body.event, { id, ...changes });
  assert.deepEqual((await a("GET", "/life-events")).body.events, [{ id, ...changes }]);
  assert.deepEqual((await a("GET", `/life-events/${id}`)).body.event, { id, ...changes });
  assert.equal((await b("GET", `/life-events/${id}`)).status, 404);
  assert.ok(!JSON.stringify(await models.LifeEvent.findById(id)).includes("honours"), "stays encrypted");

  // Year-only dates and clearing linked documents work too
  assert.deepEqual((await a("PUT", `/life-events/${id}`, { ...changes, date: "1999", documentIds: [] })).body.event, { id, ...changes, date: "1999", documentIds: [] });

  for (const bad of [{ title: "" }, { date: "soon" }, { date: "2021-13-01" }, { category: "Career" }, { importance: "huge" }, { description: "x".repeat(2001) }, { documentIds: "x" }, { documentIds: [foreign.id] }, { documentIds: ["0123456789abcdef01234567"] }]) {
    assert.equal((await a("PUT", `/life-events/${id}`, { ...changes, ...bad })).status, 400, JSON.stringify(bad));
  }
  assert.equal((await a("GET", "/life-events")).body.events[0].date, "1999", "failed edits change nothing");

  assert.equal((await b("PUT", `/life-events/${id}`, changes)).status, 404);
  assert.equal((await a("PUT", "/life-events/not-an-id", changes)).status, 404);
  assert.equal((await client()("PUT", `/life-events/${id}`, changes)).status, 401);
  assert.equal((await a("GET", "/life-events")).body.events[0].title, "Graduated with honours");
});

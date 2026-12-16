import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

// Set before the app is imported; dotenv never overrides existing variables.
Object.assign(process.env, { NODE_ENV: "test", ENCRYPTION_KEY: "ab".repeat(32), CLIENT_ORIGIN: "http://app.test", ANTHROPIC_API_KEY: "", TRUST_PROXY: "1" });

const { createApp } = await import("../app.js");
const { outbox } = await import("../lib/mail.js");
const models = await import("../models/index.js");
const { Conversation } = await import("../models/assistant.js");
const { claudeEngine, setClaudeClient, MODEL } = await import("../lib/assistant/claude.js");
const { createToolbox, toolDefinitions } = await import("../lib/assistant/tools.js");
const { parseDate, mask, similar } = await import("../lib/assistant/text.js");

let mongo, server, base;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri("test"));
  await Promise.all([...Object.values(models), Conversation].filter((m) => m.init).map((m) => m.init()));
  server = await new Promise((resolve) => { const s = createApp().listen(0, () => resolve(s)); });
  base = `http://localhost:${server.address().port}/api`;
  await seed();
});
after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

let clients = 0;
function client() {
  let cookie = "";
  const ip = `10.9.0.${++clients}`;
  const call = async (method, path, body) => {
    const form = body instanceof FormData;
    const res = await fetch(base + path, {
      method,
      headers: { "X-Requested-With": "DigiNest", "X-Forwarded-For": ip, Cookie: cookie, ...(body && !form && { "Content-Type": "application/json" }) },
      body: form ? body : body && JSON.stringify(body),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const raw = await res.text();
    const json = res.headers.get("content-type")?.includes("json") ? JSON.parse(raw) : null;
    return { status: res.status, body: json, raw, headers: res.headers };
  };
  return call;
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

const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

async function addDocument(api, values) {
  const form = new FormData();
  const all = { number: "X0000000", category: "Identity", issueDate: "2020-01-01", customFields: "[]", ...values };
  for (const [key, value] of Object.entries(all)) form.set(key, value);
  const res = await api("POST", "/documents", form);
  assert.equal(res.status, 201, res.raw);
  return res.body.document;
}

// Sends a chat message and parses the event stream
async function chat(api, message, conversationId) {
  const res = await api("POST", "/assistant/chat", { message, ...(conversationId && { conversationId }) });
  if (res.status !== 200) return { status: res.status, body: JSON.parse(res.raw) };
  const events = res.raw.trim().split("\n\n").map((block) => {
    const [, event] = block.match(/^event: (\w+)/m);
    const [, data] = block.match(/^data: (.*)$/m);
    return { event, data: JSON.parse(data) };
  });
  const done = events.find((e) => e.event === "done")?.data;
  const text = events.filter((e) => e.event === "delta").map((e) => e.data.text).join("");
  return { status: 200, headers: res.headers, events, done, text };
}

let owner, docs;
async function seed() {
  owner = await newUser("asker");
  docs = {
    passport: await addDocument(owner, { title: "Passport", number: "M1234567", expiryDate: day(40) }),
    pan: await addDocument(owner, { title: "PAN Card", number: "ABCDE1234F", customFields: '[{"name":"Name","value":"Ravi Kumar"},{"name":"Date of birth","value":"1990-01-31"}]' }),
    aadhaar: await addDocument(owner, { title: "Aadhaar Card", number: "123412341234", customFields: '[{"name":"Name","value":"Ravi K"},{"name":"Date of birth","value":"1990-01-31"}]' }),
    car: await addDocument(owner, { title: "Car Insurance", category: "Vehicle", number: "POL998877", expiryDate: day(200) }),
    puc: await addDocument(owner, { title: "PUC Certificate", category: "Vehicle", number: "PUC4455", expiryDate: day(30) }),
    salary: await addDocument(owner, { title: "Salary Slip October", category: "Finance", number: "SAL1" }),
  };
}

test("helpers: masking, fuzzy matching and dates", () => {
  assert.equal(mask("123412341234"), "••••••••1234");
  assert.equal(mask("12"), "••••");
  assert.ok(similar("pasport", "passport") && similar("licence", "license") && !similar("pan", "plan"));
  const now = new Date(2026, 11, 16);
  assert.equal(parseDate("renew insurance on 5 March", now).date, "2027-03-05");
  assert.equal(parseDate("on March 5th 2028", now).date, "2028-03-05");
  assert.equal(parseDate("by 20/12/2026", now).date, "2026-12-20");
  assert.equal(parseDate("in 2 weeks", now).date, "2026-12-30");
  assert.equal(parseDate("tomorrow", now).date, "2026-12-17");
  assert.equal(parseDate("nothing here", now), null);
});

test("SSE endpoint: event-stream with start, deltas and a final done event", async () => {
  const reply = await chat(owner, "Hello");
  assert.equal(reply.status, 200);
  assert.match(reply.headers.get("content-type"), /text\/event-stream/);
  assert.equal(reply.events[0].event, "start");
  assert.equal(reply.events[0].data.engine, "local");
  assert.ok(reply.events.filter((e) => e.event === "delta").length > 1, "text is streamed in pieces");
  assert.equal(reply.events.at(-1).event, "done");
  assert.ok(reply.done.conversationId);
  assert.equal(reply.done.engine, "local");
  assert.equal(reply.done.text, reply.text);
  for (const key of ["cards", "actions", "sources", "suggestions"]) assert.ok(Array.isArray(reply.done[key]), key);

  assert.equal((await chat(owner, "")).status, 400);
  assert.equal((await chat(owner, "x".repeat(2001))).status, 400);
  assert.equal((await client()("POST", "/assistant/chat", { message: "hi" })).status, 401);
});

test("local engine answers the example questions", async () => {
  let r = await chat(owner, "When does my passport expire?");
  assert.match(r.text, /Passport/);
  assert.match(r.text, /in 40 days/);
  assert.equal(r.done.cards[0].type, "document");
  assert.equal(r.done.cards[0].to, `/documents/${docs.passport.id}`);
  assert.deepEqual(r.done.sources.map((s) => s.title), ["Passport"]);

  r = await chat(owner, "When does my pasport expire?"); // typo
  assert.match(r.text, /in 40 days/);

  r = await chat(owner, "Which documents are expiring in the next 90 days?");
  assert.match(r.text, /2 documents/);
  assert.match(r.text, /PUC Certificate[\s\S]*Passport/);
  assert.doesNotMatch(r.text, /Car Insurance/);

  r = await chat(owner, "Is my car insurance still valid, and when is the renewal due?");
  assert.match(r.text, /Car Insurance\*\* is valid until/);

  r = await chat(owner, "What documents do I need to apply for a home loan, and which do I already have?");
  const checklist = r.done.cards.find((c) => c.type === "checklist");
  assert.equal(checklist.slug, "home_loan");
  assert.equal(checklist.items.find((i) => i.id === "pan").state, "have");
  assert.equal(checklist.items.find((i) => i.id === "pan").document.id, docs.pan.id);
  assert.match(r.text, /Still missing/);
  assert.match(r.text, /Property papers/);

  r = await chat(owner, "My son was born. What do I need to do now?");
  assert.equal(r.done.cards.find((c) => c.type === "checklist").slug, "newborn");

  r = await chat(owner, "What is missing before I can book a passport appointment?");
  assert.equal(r.done.cards.find((c) => c.type === "checklist").slug, "passport");

  r = await chat(owner, "Show my PAN number (masked)");
  assert.match(r.text, /••••••234F/);
  assert.doesNotMatch(JSON.stringify(r.events), /ABCDE1234F/, "the full number never leaves the server");

  r = await chat(owner, "Remind me to renew insurance on 5 March");
  const proposal = r.done.cards.find((c) => c.type === "reminder");
  assert.equal(proposal.title, "Renew insurance");
  assert.equal(proposal.group, "Renewal");
  assert.match(proposal.date, /^\d{4}-03-05$/);
  assert.match(r.text, /Confirm/);
  assert.equal((await owner("GET", "/reminders")).body.reminders.filter((x) => !x.automatic).length, 0, "nothing is saved before confirming");

  r = await chat(owner, "Remind me to renew my PUC a week before it ends");
  assert.equal(r.done.cards.find((c) => c.type === "reminder").date, day(23));

  r = await chat(owner, "Who has accessed my documents this month?");
  assert.match(r.text, /Nobody opened|opened/);

  r = await chat(owner, "How do I share my PAN with my bank for 24 hours?");
  assert.match(r.text, new RegExp(`/share/${docs.pan.id}`));
  assert.match(r.text, /1 day/);
  assert.ok(r.done.cards.some((c) => c.type === "links"));

  r = await chat(owner, "If something happens to me, who can open my vault and what happens then?");
  assert.match(r.text, /nobody/i);

  r = await chat(owner, "Which documents have name or date-of-birth mismatches?");
  assert.match(r.text, /Name\*\* differs/);
  assert.match(r.text, /Ravi K"/);
  assert.doesNotMatch(r.text, /Date of birth\*\* differs/);

  r = await chat(owner, "What do the family members I've shared with see right now?");
  assert.match(r.text, /only you/i);

  r = await chat(owner, "open settings");
  assert.deepEqual(r.done.actions[0], { type: "navigate", to: "/settings", label: "Settings", auto: true });

  r = await chat(owner, "मेरा पासपोर्ट कब समाप्त होगा?");
  assert.match(r.text, /Passport/);
  r = await chat(owner, "నా పాస్‌పోర్ట్ గడువు ఎప్పుడు?");
  assert.match(r.text, /Passport/);
  r = await chat(owner, "होम लोन के लिए क्या चाहिए?");
  assert.equal(r.done.cards.find((c) => c.type === "checklist").slug, "home_loan");

  r = await chat(owner, "What's the weather in Delhi?");
  assert.match(r.text, /can't do that yet/);
  assert.ok(r.done.suggestions.length);
});

test("asks clarifying questions and understands the answer next time", async () => {
  let r = await chat(owner, "Remind me to renew insurance");
  assert.match(r.text, /When should I remind you/);
  assert.deepEqual(r.done.suggestions, ["In 1 week", "In 1 month", "In 3 months", "Pick a date"]);
  const id = r.done.conversationId;
  r = await chat(owner, "In 1 month", id);
  const proposal = r.done.cards.find((c) => c.type === "reminder");
  assert.equal(proposal.title, "Renew insurance");
  assert.equal(proposal.group, "Renewal");
  assert.ok(proposal.date > day(27) && proposal.date < day(32));

  r = await chat(owner, "What do I need for a loan?", id);
  assert.match(r.text, /Which kind of loan/);
  assert.ok(r.done.suggestions.includes("Personal loan"));
  r = await chat(owner, "Personal loan", id);
  assert.match(r.text, /Personal loan/);
  assert.match(r.text, /salary slips/i);
  assert.match((await chat(owner, "What do I need for a loan?", id)).text, /Which kind/);
  r = await chat(owner, "home", id);
  assert.equal(r.done.cards.find((c) => c.type === "checklist").slug, "home_loan");

  r = await chat(owner, "Share my ID");
  assert.match(r.text, /Which document/);
  assert.ok(r.done.suggestions.includes("PAN Card") && !r.done.suggestions.includes("Car Insurance"));
  const share = r.done.conversationId;
  r = await chat(owner, "PAN Card", share);
  assert.match(r.text, /Who are you sharing your \*\*PAN Card/);
  r = await chat(owner, "My bank", share);
  assert.match(r.text, new RegExp(`/share/${docs.pan.id}`));
  assert.match(r.text, /My bank/);

  // A new question instead of an answer is handled normally
  r = await chat(owner, "Remind me to call the bank");
  r = await chat(owner, "When does my passport expire?", r.done.conversationId);
  assert.match(r.text, /in 40 days/);
});

test("general questions use the knowledge base; every reply has suggestions; greeting is personal", async () => {
  let r = await chat(owner, "How do I renew my passport?");
  assert.match(r.text, /Passport Seva/);
  assert.match(r.text, /check the official portal/);
  assert.match(r.text, /Your \*\*Passport\*\* is valid until/);
  r = await chat(owner, "What is Aadhaar?");
  assert.match(r.text, /UIDAI/);
  r = await chat(owner, "How to apply for PAN card");
  assert.match(r.text, /e-PAN/);
  r = await chat(owner, "पैन कार्ड कैसे बनवाएं");
  assert.match(r.text, /PAN card/);
  r = await chat(owner, "How do I get an ABHA health ID?");
  assert.match(r.text, /abha\.abdm\.gov\.in/);

  for (const question of ["Hello", "thanks", "What's the weather in Delhi?", "Show my reminders", "open settings"]) {
    r = await chat(owner, question);
    assert.ok(r.done.suggestions.length > 0, `suggestions for ${question}`);
  }
  r = await chat(owner, "Hello");
  assert.match(r.text, /^Hello asker!/);
  assert.match(r.text, /PUC Certificate\*\* expires in 30 days/);

  const { Profile } = await import("../models/profile.js");
  const { encryptJson } = await import("../lib/crypto.js");
  await Profile.create({ userId: owner.id, secret: encryptJson({ lifeStage: "working", goals: ["newborn"] }), completed: true });
  const status = (await owner("GET", "/assistant/status")).body;
  assert.ok(status.suggestions.includes("We had a baby. What do I need to do now?"));
  assert.equal(status.name, "asker");
});

test("tools only see the user's own vault and shared vaults, and log family reads", async () => {
  const stranger = await newUser("stranger");
  let r = await chat(stranger, "When does my passport expire?");
  assert.doesNotMatch(r.text, /in 40 days/);
  assert.equal(r.done.cards.filter((c) => c.type === "document").length, 0);

  const req = (user) => ({ user, userId: user._id, ip: "127.0.0.1", headers: {} });
  const strangerUser = await models.User.findById(stranger.id);
  let box = await createToolbox(req(strangerUser));
  assert.deepEqual((await box.run("get_document", { id: docs.passport.id })), { error: "Document not found" });
  assert.equal((await box.run("search_documents", { query: "passport", includeFamily: true })).count, 0);
  assert.deepEqual(await box.run("search_documents", { query: { $ne: null } }), { error: "query must be a short string" });
  assert.match((await box.run("create_reminder", { title: "x", group: "Renewal", date: "2000-01-01" })).error, /past/);

  await models.FamilyLink.create({ ownerId: owner.id, memberEmail: stranger.email, memberId: stranger.id, name: "Stranger", relation: "Friend", role: "view", status: "Active" });
  box = await createToolbox(req(strangerUser));
  const found = await box.run("search_documents", { query: "passport", includeFamily: true });
  assert.equal(found.count, 1);
  assert.equal(found.documents[0].owner, "asker");
  assert.equal(found.documents[0].maskedNumber, "••••4567");
  assert.equal((await box.run("search_documents", { query: "passport" })).count, 0, "own vault only by default");
  const detail = await box.run("get_document", { id: docs.passport.id });
  assert.equal(detail.title, "Passport");
  const log = await models.AccessLog.find({ ownerId: owner.id, viewer: /stranger/ });
  assert.ok(log.some((e) => e.action === "Viewed details with the assistant"));

  r = await chat(owner, "What do the family members I've shared with see right now?");
  assert.match(r.text, /Stranger\*\* \(Friend\): can view your documents/);
  await models.FamilyLink.deleteMany({});
});

test("conversations: continue, list, read, delete; stored encrypted and per user", async () => {
  const user = await newUser("historian");
  const first = await chat(user, "What can you do?");
  const id = first.done.conversationId;
  const second = await chat(user, "Show my reminders", id);
  assert.equal(second.done.conversationId, id);

  const list = (await user("GET", "/assistant/conversations")).body.conversations;
  assert.equal(list.length, 1);
  assert.equal(list[0].title, "What can you do?");
  assert.equal(list[0].messageCount, 4);

  const full = (await user("GET", `/assistant/conversations/${id}`)).body.conversation;
  assert.deepEqual(full.messages.map((m) => m.role), ["user", "assistant", "user", "assistant"]);
  assert.equal(full.messages[2].text, "Show my reminders");
  assert.equal(full.messages[3].engine, "local");

  const raw = await mongoose.connection.collection("assistantconversations").findOne({ _id: new mongoose.Types.ObjectId(id) });
  assert.doesNotMatch(JSON.stringify(raw), /reminders|What can you do/, "message text is encrypted at rest");

  // Someone else can't read, continue or delete it
  const other = await newUser("intruder");
  assert.equal((await other("GET", `/assistant/conversations/${id}`)).status, 404);
  assert.equal((await chat(other, "hi", id)).status, 404);
  assert.equal((await other("DELETE", `/assistant/conversations/${id}`)).status, 404);
  assert.equal((await other("GET", "/assistant/conversations")).body.conversations.length, 0);
  assert.equal((await chat(user, "hi", "not-an-id")).status, 404);

  assert.equal((await user("DELETE", `/assistant/conversations/${id}`)).status, 204);
  assert.equal((await user("GET", `/assistant/conversations/${id}`)).status, 404);

  const status = (await owner("GET", "/assistant/status")).body;
  assert.equal(status.engine, "local");
  assert.equal(status.aiAvailable, false);
  assert.match(status.suggestions[0], /PUC Certificate/);
});

// A stand-in for client.beta.messages.stream that replays scripted responses
function fakeClient(responses) {
  const requests = [];
  return {
    requests,
    beta: {
      messages: {
        stream(params) {
          requests.push(structuredClone(params));
          const response = responses.shift();
          const listeners = [];
          return {
            on(event, fn) {
              if (event === "text") listeners.push(fn);
              return this;
            },
            async finalMessage() {
              for (const block of response.content) if (block.type === "text") listeners.forEach((fn) => fn(block.text));
              return response;
            },
          };
        },
      },
    },
  };
}

test("Claude engine: tool loop with masked results, cached system prompt and streamed text", async () => {
  const fake = fakeClient([
    {
      stop_reason: "tool_use",
      content: [
        { type: "text", text: "Let me check." },
        { type: "tool_use", id: "t1", name: "search_documents", input: { query: "aadhaar" } },
        { type: "tool_use", id: "t2", name: "create_reminder", input: { title: "Update Aadhaar", group: "Correction", date: day(10) } },
      ],
    },
    { stop_reason: "end_turn", content: [{ type: "text", text: "Your **Aadhaar Card** ends in 1234." }] },
  ]);
  setClaudeClient(fake);
  const user = await models.User.findById(owner.id);
  const toolbox = await createToolbox({ user, userId: user._id, ip: "127.0.0.1", headers: {} });
  const deltas = [];
  const answer = await claudeEngine({
    history: [{ role: "user", text: "hi" }, { role: "assistant", text: "Hello!" }],
    message: "Show my Aadhaar and remind me to update it",
    toolbox,
    today: "2026-12-16",
    emit: (event, data) => deltas.push(data.text),
  });
  assert.equal(answer.text, "Let me check.\n\nYour **Aadhaar Card** ends in 1234.");
  assert.equal(deltas.join(""), answer.text);

  const [first, second] = fake.requests;
  assert.equal(first.model, MODEL);
  assert.equal(first.system[0].cache_control.type, "ephemeral");
  assert.deepEqual(first.tools, toolDefinitions);
  assert.equal(first.messages.length, 3);
  assert.match(first.messages[2].content, /Today is 2026-12-16/);
  const results = second.messages.at(-1).content;
  assert.deepEqual(results.map((r) => r.tool_use_id), ["t1", "t2"]);
  assert.doesNotMatch(JSON.stringify(second.messages), /123412341234/, "Claude never sees the full number");
  assert.match(results[0].content, /••••••••1234/);
  assert.equal(JSON.parse(results[1].content).needsConfirmation, true);

  assert.ok(toolbox.collected.cards.some((c) => c.type === "document" && c.id === docs.aadhaar.id));
  assert.ok(toolbox.collected.cards.some((c) => c.type === "reminder" && c.title === "Update Aadhaar"));
  assert.equal(await models.Reminder.countDocuments({ title: "Update Aadhaar" }), 0);

  // A bad tool input is answered with an error, not run
  const bad = fakeClient([
    { stop_reason: "tool_use", content: [{ type: "tool_use", id: "t3", name: "list_expiring", input: { days: "lots" } }] },
    { stop_reason: "end_turn", content: [{ type: "text", text: "Sorry." }] },
  ]);
  setClaudeClient(bad);
  await claudeEngine({ history: [], message: "x", toolbox, today: "2026-12-16", emit: () => {} });
  assert.match(bad.requests[1].messages.at(-1).content[0].content, /days must be/);
  assert.equal(bad.requests[1].messages.at(-1).content[0].is_error, true);
  setClaudeClient(null);
});

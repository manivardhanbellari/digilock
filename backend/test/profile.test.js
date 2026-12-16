import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

Object.assign(process.env, { NODE_ENV: "test", ENCRYPTION_KEY: "ab".repeat(32), CLIENT_ORIGIN: "http://app.test", ANTHROPIC_API_KEY: "", TRUST_PROXY: "1" });

const { createApp } = await import("../app.js");
const { outbox } = await import("../lib/mail.js");
const models = await import("../models/index.js");
const { Profile } = await import("../models/profile.js");
const { checklistFor, getChecklist, matchChecklist, CHECKLISTS } = await import("../lib/personalization/checklists.js");
const { buildRecommendations, vaultCompleteness } = await import("../lib/personalization/recommendations.js");
const { parseProfileUpdate, DEFAULT_PROFILE } = await import("../lib/personalization/profile.js");
const { isType } = await import("../lib/personalization/catalog.js");

let mongo, server, base;
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri("test"));
  await Promise.all([...Object.values(models), Profile].filter((m) => m.init).map((m) => m.init()));
  server = await new Promise((resolve) => { const s = createApp().listen(0, () => resolve(s)); });
  base = `http://localhost:${server.address().port}/api`;
});
after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

let clients = 0;
function client() {
  let cookie = "";
  const ip = `10.1.0.${++clients}`;
  return async (method, path, body) => {
    const form = body instanceof FormData;
    const res = await fetch(base + path, {
      method,
      headers: { "X-Requested-With": "DigiNest", "X-Forwarded-For": ip, Cookie: cookie, ...(body && !form && { "Content-Type": "application/json" }) },
      body: form ? body : body && JSON.stringify(body),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const text = await res.text();
    return { status: res.status, body: res.headers.get("content-type")?.includes("json") ? JSON.parse(text) : null };
  };
}
const lastToken = (to) => outbox.findLast((m) => m.to === to && m.text.includes("#")).text.match(/#(\S+)/)[1];
async function newUser(name, verify = true) {
  const api = client();
  const email = `${name}@test.com`;
  const { status, body } = await api("POST", "/auth/register", { name, email, password: "password-1" });
  assert.equal(status, 201);
  if (verify) assert.equal((await api("POST", "/auth/verify-email", { token: lastToken(email) })).status, 204);
  return Object.assign(api, { email, id: body.user.id });
}
const ymd = (days, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
async function addDocument(api, values) {
  const form = new FormData();
  for (const [k, v] of Object.entries({ number: "X1", category: "Identity", issueDate: "2020-01-01", customFields: "[]", ...values })) form.set(k, v);
  const res = await api("POST", "/documents", form);
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.document;
}

// ---------- pure functions ----------

test("profile validation accepts good input and refuses bad fields", () => {
  const now = new Date("2026-06-01");
  const { profile, completed } = parseProfileUpdate({
    forWhom: "family", lifeStage: "working", state: "Telangana", birthYear: 1990, goals: ["passport", "passport", "home_loan"],
    documentsHave: ["aadhaar"], reminderLeadDays: 60, household: { spouse: true, children: [{ name: "Anu", birthYear: 2020 }] }, completed: true,
  }, DEFAULT_PROFILE, now);
  assert.equal(completed, true);
  assert.deepEqual(profile.goals, ["passport", "home_loan"]);
  assert.deepEqual(profile.household, { spouse: true, parents: false, dependents: 0, children: [{ name: "Anu", birthYear: 2020 }] });

  const bad = [
    { lifeStage: "astronaut" }, { state: "Atlantis" }, { goals: ["world_tour"] }, { goals: "passport" }, { documentsHave: [{ $ne: 1 }] },
    { reminderLeadDays: 45 }, { birthYear: 2099 }, { household: { children: [{ birthYear: 1800 }] } }, { household: { pets: 3 } },
    { household: { children: Array(11).fill({ birthYear: 2020 }) } }, { isAdmin: true }, { forWhom: "everyone" }, { completed: "yes" },
  ];
  for (const body of bad) assert.throws(() => parseProfileUpdate(body, DEFAULT_PROFILE, now), (e) => e.status === 400, JSON.stringify(body));
  // Partial updates keep earlier answers
  assert.equal(parseProfileUpdate({ state: "Kerala" }, profile, now).profile.lifeStage, "working");
});

test("title matching avoids near misses", () => {
  assert.ok(isType("pan", { title: "PAN Card" }));
  assert.ok(!isType("pan", { title: "Company panel letter" }));
  assert.ok(isType("driving_licence", { title: "Driving Licence" }));
  assert.ok(!isType("driving_licence", { title: "Learner's licence" }));
  assert.ok(isType("twelfth", { title: "PUC II marksheet" }));
  assert.ok(!isType("puc", { title: "PUC II marksheet" }));
  assert.ok(!isType("rent_agreement", { title: "Parent's current address" }));
});

test("checklist matching reports have, expiring, expired and missing", () => {
  const now = new Date("2026-06-01T12:00:00");
  const docs = [
    { id: "a", title: "Aadhaar Card" },
    { id: "p", title: "PAN card" },
    { id: "s", title: "Salary slip May", expiryDate: ymd(-5, now) },
    { id: "b", title: "Bank statement", expiryDate: ymd(20, now) },
  ];
  const result = matchChecklist(getChecklist("home_loan"), docs, { now, said: ["property_papers"] });
  const state = Object.fromEntries(result.items.map((i) => [i.id, i.state]));
  assert.equal(state.pan, "have");
  assert.equal(state.salary_slips, "expired");
  assert.equal(state.bank_statement, "expiring");
  assert.equal(state.form16_itr, "missing");
  assert.equal(state.nri, "step");
  const property = result.items.find((i) => i.id === "property");
  assert.equal(property.saidHave, true);
  assert.match(property.action.to, /^\/documents\/add\?category=Property&title=/);
  assert.equal(result.items.find((i) => i.id === "bank_statement").action.label, "Remind me");
  // Required documents: pan, id, address, salary, bank, form16, photos, property = 8; ready: pan, id, address, bank
  assert.deepEqual(result.progress, { ready: 4, total: 8, percent: 50 });
  assert.ok(result.verifyNote.includes("check"));
  // A valid copy beats an expired one
  const two = matchChecklist(getChecklist("passport"), [{ id: "old", title: "Passport old", expiryDate: "2001-01-01" }, { id: "new", title: "Aadhaar" }], { now });
  assert.equal(two.items[0].state, "have");
});

test("checklistFor finds a list from a slug or a sentence", () => {
  assert.equal(checklistFor("home_loan").slug, "home_loan");
  assert.equal(checklistFor("My son was born last week").slug, "newborn");
  assert.equal(checklistFor("what do I need for a home loan?").slug, "home_loan");
  assert.equal(checklistFor("passport"), getChecklist("passport"));
  assert.equal(checklistFor("weather today"), null);
  assert.equal(checklistFor(""), null);
  for (const list of CHECKLISTS) assert.ok(list.items.length >= 4, list.slug);
});

test("recommendations follow the profile, vault and account", () => {
  const now = new Date("2026-06-01T12:00:00");
  const profile = {
    ...DEFAULT_PROFILE, lifeStage: "working", birthYear: 1986, goals: ["passport"], documentsHave: ["passport", "driving_licence"],
    household: { spouse: true, parents: false, dependents: 0, children: [{ name: "Riya", birthYear: 2021 }, { name: "", birthYear: 2011 }] },
  };
  const documents = [
    { id: "d1", title: "Aadhaar Card" },
    { id: "d2", title: "Driving licence" },
    { id: "d3", title: "Car insurance", expiryDate: ymd(10, now) },
    { id: "d4", title: "Old PUC", expiryDate: ymd(-3, now) },
    { id: "d5", title: "Riya birth certificate" },
  ];
  const recs = buildRecommendations({ profile, completed: false, documents, now, account: { emailVerified: false, twoFactorEnabled: false, emergencyContacts: 0 } });
  const ids = recs.map((r) => r.id);
  for (const id of [
    "setup:onboarding", "security:verify-email", "security:2fa", "security:emergency-contact", "expiring:d3", "expired:d4", "said-have:passport",
    "core:pan", "core:marriage_certificate", "child:0:aadhaar", "child:1:birth_certificate", "child:0:aadhaar-update:5", "child:1:aadhaar-update:15",
    "child:0:minor-passport", "age:dl-40", "goal:passport",
  ]) assert.ok(ids.includes(id), `missing ${id}`);
  for (const id of ["said-have:driving_licence", "core:aadhaar", "child:0:birth_certificate"]) assert.ok(!ids.includes(id), `unexpected ${id}`);
  for (const r of recs) {
    assert.ok(r.title && r.reason && r.action?.to && ["high", "medium", "low"].includes(r.priority), r.id);
  }
  // Sorted: all high before medium before low
  const rank = { high: 3, medium: 2, low: 1 };
  assert.ok(recs.every((r, i) => i === 0 || rank[recs[i - 1].priority] >= rank[r.priority]));

  // Dismissed for good, snoozed until later, and an expired snooze
  const dismissed = [{ id: "security:2fa", until: null }, { id: "core:pan", until: new Date("2026-07-01") }, { id: "goal:passport", until: new Date("2026-05-01") }];
  const after = buildRecommendations({ profile, completed: true, documents, now, dismissed, account: { emailVerified: true, twoFactorEnabled: false, emergencyContacts: 1 } }).map((r) => r.id);
  for (const id of ["security:2fa", "core:pan", "setup:onboarding", "security:verify-email", "security:emergency-contact"]) assert.ok(!after.includes(id), id);
  assert.ok(after.includes("goal:passport"));

  // Retired people see the life certificate reminder in the autumn only
  const retired = { ...DEFAULT_PROFILE, lifeStage: "retired" };
  assert.ok(buildRecommendations({ profile: retired, completed: true, now: new Date("2026-10-15") }).some((r) => r.id.startsWith("retired:life-certificate")));
  assert.ok(!buildRecommendations({ profile: retired, completed: true, now: new Date("2026-03-15") }).some((r) => r.id.startsWith("retired:life-certificate")));
});

test("vault completeness counts expected documents and goal checklists", () => {
  assert.equal(vaultCompleteness(DEFAULT_PROFILE, []), null);
  const result = vaultCompleteness({ ...DEFAULT_PROFILE, lifeStage: "student", documentsHave: ["tenth"] }, [{ id: "1", title: "Aadhaar" }]);
  assert.deepEqual(result, { percent: 50, ready: 1, total: 2, missing: ["10th marksheet"] });
});

// ---------- API ----------

test("profile API: login required, defaults, validation, encryption and per-user data", async () => {
  assert.equal((await client()("GET", "/profile")).status, 401);
  assert.equal((await client()("GET", "/checklists")).status, 401);
  assert.equal((await client()("GET", "/profile/recommendations")).status, 401);

  const asha = await newUser("asha-profile");
  let res = await asha("GET", "/profile");
  assert.equal(res.status, 200);
  assert.equal(res.body.completed, false);
  assert.deepEqual(res.body.profile.goals, []);

  res = await asha("GET", "/profile/options");
  assert.ok(res.body.goals.length && res.body.states.includes("Telangana") && res.body.documents.find((d) => d.id === "aadhaar").icon);

  assert.equal((await asha("PUT", "/profile", { lifeStage: "pilot" })).status, 400);
  assert.equal((await asha("PUT", "/profile", { goals: { $gt: "" } })).status, 400);
  res = await asha("PUT", "/profile", { lifeStage: "working", state: "Telangana", goals: ["passport"], documentsHave: ["pan"], household: { children: [{ name: "Kiran", birthYear: 2022 }] } });
  assert.equal(res.status, 200);
  assert.equal(res.body.completed, false);
  res = await asha("PUT", "/profile", { completed: true });
  assert.equal(res.body.completed, true);
  assert.equal(res.body.profile.state, "Telangana");

  // Stored encrypted
  const stored = await Profile.findOne({ userId: asha.id }).lean();
  assert.ok(stored.secret && !JSON.stringify(stored).includes("Kiran") && !JSON.stringify(stored).includes("Telangana"));

  // Another user can't see it
  const ravi = await newUser("ravi-profile");
  assert.equal((await ravi("GET", "/profile")).body.profile.state, "");
});

test("recommendations, dismiss and checklists API", async () => {
  const api = await newUser("meera-profile");
  await api("PUT", "/profile", { lifeStage: "working", goals: ["home_loan"], documentsHave: ["passport"], completed: true });
  await addDocument(api, { title: "PAN Card" });
  await addDocument(api, { title: "Aadhaar Card" });

  let res = await api("GET", "/profile/recommendations");
  assert.equal(res.status, 200);
  let ids = res.body.recommendations.map((r) => r.id);
  assert.ok(ids.includes("said-have:passport") && ids.includes("security:2fa") && ids.includes("goal:home_loan"));
  assert.ok(!ids.includes("setup:onboarding") && !ids.includes("core:pan"));
  assert.equal(res.body.goals[0].slug, "home_loan");
  // passport, aadhaar, pan expected (2 uploaded) + home loan checklist
  assert.equal(res.body.completeness.total, 3 + res.body.goals[0].progress.total);
  assert.deepEqual(res.body.completeness.missing, ["Passport"]);
  assert.ok(res.body.goals[0].progress.ready >= 3);

  assert.equal((await api("POST", "/profile/recommendations/security:2fa/dismiss", {})).status, 200);
  assert.equal((await api("POST", "/profile/recommendations/said-have:passport/dismiss", { days: 7 })).body.until !== null, true);
  assert.equal((await api("POST", "/profile/recommendations/x/dismiss", { days: 0 })).status, 400);
  assert.equal((await api("POST", "/profile/recommendations/bad id!/dismiss", {})).status, 400);
  ids = (await api("GET", "/profile/recommendations")).body.recommendations.map((r) => r.id);
  assert.ok(!ids.includes("security:2fa") && !ids.includes("said-have:passport"));
  assert.equal((await api("DELETE", "/profile/recommendations/dismissed")).status, 204);
  ids = (await api("GET", "/profile/recommendations")).body.recommendations.map((r) => r.id);
  assert.ok(ids.includes("security:2fa"));

  res = await api("GET", "/checklists");
  assert.equal(res.status, 200);
  assert.equal(res.body.checklists[0].slug, "home_loan");
  assert.equal(res.body.checklists[0].forYou, true);
  assert.ok(res.body.verifyNote);
  res = await api("GET", "/checklists/home_loan");
  assert.equal(res.body.checklist.items.find((i) => i.id === "pan").state, "have");
  assert.equal((await api("GET", "/checklists/nope")).status, 404);

  // Another user's documents never count
  const other = await newUser("other-profile");
  const theirs = (await other("GET", "/checklists/home_loan")).body.checklist;
  assert.equal(theirs.items.find((i) => i.id === "pan").state, "missing");
});

test("unverified email shows up as a recommendation; deleting the account removes the profile", async () => {
  const api = await newUser("unverified-profile", false);
  await api("PUT", "/profile", { lifeStage: "student" });
  const ids = (await api("GET", "/profile/recommendations")).body.recommendations.map((r) => r.id);
  assert.ok(ids.includes("security:verify-email") && ids.includes("setup:onboarding") && ids.includes("core:tenth"));
  assert.equal(await Profile.countDocuments({ userId: api.id }), 1);
  const res = await api("DELETE", "/account", { password: "password-1", confirm: "DELETE" });
  assert.equal(res.status, 204, JSON.stringify(res.body));
  assert.equal(await Profile.countDocuments({ userId: api.id }), 0);
});

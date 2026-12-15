import { after, afterEach, before, mock, test } from "node:test";
import assert from "node:assert/strict";

// Set before the app is imported; dotenv never overrides existing variables.
process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters";

const { default: jwt } = await import("jsonwebtoken");
const { default: bcrypt } = await import("bcryptjs");
const { User } = await import("../models/User.js");
const { createApp } = await import("../app.js");

const USER_ID = "64b7f0c2a1b2c3d4e5f60718";
let server;
let base;

before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://localhost:${server.address().port}/api/auth`;
});
after(() => server.close());
afterEach(() => mock.restoreAll());

const post = (path, body, token) =>
  fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  });

const stubUser = (user) => {
  mock.method(User, "findOne", () => ({ select: async () => user }));
  mock.method(User, "findById", async () => user);
};

test("rejects tokens signed with the old hardcoded secret", async () => {
  stubUser(new User({ _id: USER_ID, name: "A", email: "a@b.com" }));
  const forged = jwt.sign({ userId: USER_ID }, "diginest_dev_secret_change_me");
  assert.equal((await post("/verify", {}, forged)).status, 401);
  const valid = jwt.sign({ userId: USER_ID }, process.env.JWT_SECRET);
  assert.equal((await post("/verify", {}, valid)).status, 200);
});

test("returns 401 when the token's account no longer exists", async () => {
  stubUser(null);
  const token = jwt.sign({ userId: USER_ID }, process.env.JWT_SECRET);
  assert.equal((await post("/verify", {}, token)).status, 401);
});

test("rejects MongoDB operators in login fields", async () => {
  stubUser(null);
  assert.equal((await post("/login", { email: { $ne: null }, password: "x" })).status, 400);
  assert.equal(User.findOne.mock.callCount(), 0);
});

test("accepts plus addresses and long domain endings, rejects invalid emails", () => {
  const emailError = (email) => new User({ name: "A", email, password: "secret1" }).validateSync()?.errors.email;
  assert.equal(emailError("name+tag@gmail.com"), undefined);
  assert.equal(emailError("me@site.info"), undefined);
  assert.ok(emailError("not-an-email"));
});

test("accepts the right password, rejects wrong ones, then rate limits", async () => {
  const password = await bcrypt.hash("correct-horse", 4);
  stubUser(new User({ _id: USER_ID, name: "A", email: "a@b.com", password }));
  assert.equal((await post("/login", { email: "a@b.com", password: "correct-horse" })).status, 200);

  const statuses = [];
  for (let i = 0; i < 11; i++) {
    statuses.push((await post("/login", { email: "a@b.com", password: "wrong" })).status);
  }
  assert.equal(statuses[0], 401);
  assert.equal(statuses.at(-1), 429);
});

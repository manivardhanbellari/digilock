import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import express from "express";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

Object.assign(process.env, { NODE_ENV: "test", ENCRYPTION_KEY: "ab".repeat(32), CLIENT_ORIGIN: "http://app.test", ANTHROPIC_API_KEY: "" });

const { limiter } = await import("../middleware/rateLimit.js");
const { MongoStore } = await import("../lib/store/mongoRateLimit.js");

let mongo;
const servers = [];

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri("scale"));
});
after(async () => {
  for (const server of servers) server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

// A stand-in for one server instance: its own Express app and its own limiter object
async function instance(name, limit, windowMs) {
  const app = express();
  app.use(limiter(name, { windowMs, limit, keyGenerator: () => "client-1", message: { error: "slow down" } }, "mongo"));
  app.get("/", (req, res) => res.json({ ok: true }));
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  servers.push(server);
  return (path = "/") => fetch(`http://localhost:${server.address().port}${path}`);
}

test("two instances sharing the database share one limit", async () => {
  const [a, b] = await Promise.all([instance("shared", 3, 60_000), instance("shared", 3, 60_000)]);
  const statuses = [];
  for (const hit of [a, b, a, b, a]) statuses.push((await hit()).status);
  assert.deepEqual(statuses, [200, 200, 200, 429, 429]);
  const res = await a();
  assert.equal(res.headers.get("ratelimit-remaining") ?? res.headers.get("ratelimit")?.match(/r=(\d+)/)?.[1], "0");
});

test("limiters with different names count separately", async () => {
  const [login, other] = await Promise.all([instance("first", 1, 60_000), instance("second", 1, 60_000)]);
  assert.equal((await login()).status, 200);
  assert.equal((await other()).status, 200);
  assert.equal((await login()).status, 429);
});

test("the count starts again after the window", async () => {
  const hit = await instance("window", 1, 800);
  assert.equal((await hit()).status, 200);
  assert.equal((await hit()).status, 429);
  await new Promise((resolve) => setTimeout(resolve, 1000));
  assert.equal((await hit()).status, 200);
});

test("the store counts atomically, decrements, resets, and has a TTL index", async () => {
  const store = new MongoStore({ prefix: "unit" });
  await store.init({ windowMs: 60_000 });
  const results = await Promise.all(Array.from({ length: 25 }, () => store.increment("k")));
  assert.deepEqual(results.map((r) => r.totalHits).sort((x, y) => x - y), Array.from({ length: 25 }, (_, i) => i + 1));
  assert.ok(results[0].resetTime > new Date());

  await store.decrement("k");
  assert.equal((await store.get("k")).totalHits, 24);
  await store.resetKey("k");
  assert.equal(await store.get("k"), undefined);

  await store.increment("a");
  const neighbour = new MongoStore({ prefix: "unit2" });
  await neighbour.init({ windowMs: 60_000 });
  await neighbour.increment("a");
  await store.resetAll();
  assert.equal(await store.get("a"), undefined);
  assert.equal((await neighbour.get("a")).totalHits, 1);

  const indexes = await mongoose.connection.collection("ratelimits").indexes();
  assert.ok(indexes.some((i) => i.key.resetTime === 1 && i.expireAfterSeconds === 0));
  assert.throws(() => new MongoStore({}), /prefix/);
});

// Empty values stop dotenv from filling these in from a developer's backend/.env
const blank = Object.fromEntries(["SMTP_URL", "CLIENT_ORIGIN", "RATE_LIMIT_STORE", "RUN_JOBS", "JOB_INTERVAL_MINUTES", "MONGO_MAX_POOL", "MONGO_MIN_POOL", "MONGO_TIMEOUT_MS", "MONGO_SOCKET_TIMEOUT_MS", "MONGO_RETRY_WRITES"].map((k) => [k, ""]));

// Loads config/env.js in a fresh process with the given settings
function loadEnv(vars) {
  const cwd = fileURLToPath(new URL("..", import.meta.url));
  const code = "const { env } = await import('./config/env.js'); console.log(JSON.stringify(env));";
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", code], {
    cwd,
    encoding: "utf8",
    env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, ENCRYPTION_KEY: "ab".repeat(32), MONGODB_URI: "mongodb://127.0.0.1:1/x", PORT: "5000", TRUST_PROXY: "0", ...blank, ...vars },
  });
  const line = result.stdout.trim().split("\n").pop();
  return { status: result.status, output: result.stdout + result.stderr, env: result.status === 0 ? JSON.parse(line) : null };
}

test("scale settings have safe defaults: shared limits and pool options in production", () => {
  const dev = loadEnv({ NODE_ENV: "test" });
  assert.equal(dev.status, 0, dev.output);
  assert.equal(dev.env.RATE_LIMIT_STORE, "memory");
  assert.equal(dev.env.RUN_JOBS, true);
  assert.equal(dev.env.MONGO_MAX_POOL, 20);
  assert.equal(dev.env.MONGO_RETRY_WRITES, true);

  const prod = loadEnv({ NODE_ENV: "production", SERVE_FRONTEND: "false", CLIENT_ORIGIN: "https://diginest.example", TRUST_PROXY: "1", RUN_JOBS: "false", MONGO_MAX_POOL: "50" });
  assert.equal(prod.status, 0, prod.output);
  assert.equal(prod.env.RATE_LIMIT_STORE, "mongo");
  assert.equal(prod.env.RUN_JOBS, false);
  assert.equal(prod.env.MONGO_MAX_POOL, 50);
  assert.match(prod.output, /SMTP_URL is not set/);
  assert.doesNotMatch(prod.output, /TRUST_PROXY is 0/);
});

test("production warns about settings that break real use", () => {
  const prod = loadEnv({ NODE_ENV: "production", SERVE_FRONTEND: "false", CLIENT_ORIGIN: "http://diginest.example" });
  assert.equal(prod.status, 0, prod.output);
  assert.match(prod.output, /needs https/);
  assert.match(prod.output, /TRUST_PROXY is 0/);
});

test("bad scale settings stop the server with a clear message", () => {
  for (const [name, value] of [["RATE_LIMIT_STORE", "redis"], ["RUN_JOBS", "maybe"], ["MONGO_MAX_POOL", "0"], ["MONGO_TIMEOUT_MS", "fast"], ["ENCRYPTION_KEY", "short"]]) {
    const result = loadEnv({ NODE_ENV: "test", [name]: value });
    assert.notEqual(result.status, 0, `${name}=${value} should be refused`);
    assert.match(result.output, new RegExp(name), `${name}=${value} should be named`);
  }
});

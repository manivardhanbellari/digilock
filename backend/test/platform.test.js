import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

// Set before the app is imported; dotenv never overrides existing variables.
Object.assign(process.env, { NODE_ENV: "test", ENCRYPTION_KEY: "ab".repeat(32), CLIENT_ORIGIN: "http://app.test", ANTHROPIC_API_KEY: "", TRUST_PROXY: "1" });

const { createApp } = await import("../app.js");
const { openapi } = await import("../openapi/index.js");
const models = await import("../models/index.js");

let mongo, server, base, app;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri("test"));
  await Promise.all(Object.values(models).filter((m) => m.init).map((m) => m.init()));
  app = createApp();
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://localhost:${server.address().port}`;
});
after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

// Every "METHOD /path" registered on an Express 4 app, with :params written as {params}
function registeredRoutes(stack, prefix = "") {
  const routes = [];
  for (const layer of stack) {
    if (layer.route) {
      const paths = [layer.route.path].flat().filter((path) => typeof path === "string");
      for (const path of paths) {
        for (const method of Object.keys(layer.route.methods)) {
          if (method !== "_all") routes.push(`${method.toUpperCase()} ${(prefix + path).replace(/\/$/, "") || "/"}`);
        }
      }
    } else if (layer.name === "router" && layer.handle.stack) {
      const mount = layer.regexp.fast_slash
        ? ""
        : layer.regexp.source.replace(/^\^/, "").replace(/\\\/\?\(\?=\\\/\|\$\)$/i, "").replace(/\\\//g, "/");
      routes.push(...registeredRoutes(layer.handle.stack, prefix + mount));
    }
  }
  return routes.map((route) => route.replace(/:(\w+)/g, "{$1}"));
}

test("every API route is described in the OpenAPI document, and nothing else", () => {
  const routes = new Set(registeredRoutes(app._router.stack).filter((route) => route.split(" ")[1].startsWith("/api")));
  const documented = new Set(Object.entries(openapi.paths).flatMap(([path, ops]) => Object.keys(ops).map((m) => `${m.toUpperCase()} ${path}`)));
  assert.ok(routes.size > 40, `found only ${routes.size} routes; the route walker may be broken`);
  const missing = [...routes].filter((route) => !documented.has(route));
  const stale = [...documented].filter((route) => !routes.has(route));
  assert.deepEqual(missing, [], "Add these routes to backend/openapi/paths/");
  assert.deepEqual(stale, [], "These documented routes no longer exist");
});

test("the OpenAPI document is valid enough for Swagger UI", () => {
  assert.equal(openapi.openapi, "3.1.0");
  const ids = new Set();
  const refs = JSON.stringify(openapi).match(/"#\/components\/\w+\/\w+"/g) ?? [];
  for (const ref of refs) {
    const [, , kind, name] = JSON.parse(ref).split("/");
    assert.ok(openapi.components[kind]?.[name], `${ref} is not defined`);
  }
  for (const [path, ops] of Object.entries(openapi.paths)) {
    for (const [method, op] of Object.entries(ops)) {
      assert.ok(op.summary, `${method} ${path} needs a summary`);
      assert.ok(!ids.has(op.operationId), `duplicate operationId ${op.operationId}`);
      ids.add(op.operationId);
      for (const name of path.match(/\{(\w+)\}/g) ?? []) {
        assert.ok(op.parameters.some((p) => p.in === "path" && `{${p.name}}` === name), `${method} ${path} lacks ${name}`);
      }
    }
  }
});

test("docs are served without the app header", async () => {
  const spec = await fetch(`${base}/api/openapi.json`);
  assert.equal(spec.status, 200);
  assert.equal((await spec.json()).info.title, "DigiNest API");
  const page = await fetch(`${base}/api/docs/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /swagger-ui/);
  const init = await (await fetch(`${base}/api/docs/swagger-ui-init.js`)).text();
  assert.match(init, /X-Requested-With/);
});

test("health pings the database", async () => {
  const res = await fetch(`${base}/api/health`);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.status, "ok");
  assert.equal(body.db, "ok");
  assert.equal(body.ai, false);
  assert.equal(typeof body.version, "string");
  assert.equal(typeof body.uptime, "number");
});

test("responses carry security headers and a request id", async () => {
  const res = await fetch(`${base}/api/health`, { headers: { "X-Request-Id": "trace-abc-123" } });
  assert.equal(res.headers.get("x-request-id"), "trace-abc-123");
  assert.match(res.headers.get("content-security-policy"), /img-src 'self' data: blob:/);
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.equal(res.headers.get("x-powered-by"), null);
  const fresh = await fetch(`${base}/api/health`, { headers: { "X-Request-Id": "bad id with spaces" } });
  assert.match(fresh.headers.get("x-request-id"), /^[0-9a-f-]{36}$/);
});

test("CORS lets the frontend origin send cookies", async () => {
  const res = await fetch(`${base}/api/auth/login`, {
    method: "OPTIONS",
    headers: { Origin: "http://app.test", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "x-requested-with,content-type" },
  });
  assert.equal(res.headers.get("access-control-allow-origin"), "http://app.test");
  assert.equal(res.headers.get("access-control-allow-credentials"), "true");
});

test("large JSON bodies are refused with the usual error shape", async () => {
  const res = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Requested-With": "DigiNest" },
    body: JSON.stringify({ email: "a@b.co", password: "x".repeat(2 * 1024 * 1024) }),
  });
  assert.equal(res.status, 413);
  assert.equal((await res.json()).error, "Invalid request");
});

test("indexes exist for the main queries", async () => {
  const has = async (Model, keys) => {
    const indexes = await Model.collection.indexes();
    assert.ok(indexes.some((index) => JSON.stringify(index.key) === JSON.stringify(keys)), `${Model.modelName} lacks ${JSON.stringify(keys)}`);
  };
  await has(models.Document, { userId: 1, createdAt: -1 });
  await has(models.Share, { tokenHash: 1 });
  await has(models.AccessLog, { ownerId: 1, createdAt: -1 });
  await has(models.FamilyLink, { memberEmail: 1 });
  const ttl = (await models.Session.collection.indexes()).find((index) => index.key.expiresAt);
  assert.equal(ttl.expireAfterSeconds, 0);
});

test("the server refuses to start with a missing encryption key, with a clear message", () => {
  const backend = fileURLToPath(new URL("..", import.meta.url));
  const result = spawnSync(process.execPath, ["-e", "import('./config/env.js')"], {
    cwd: backend,
    env: { ...process.env, NODE_ENV: "development", ENCRYPTION_KEY: "too-short", PORT: "abc" },
    encoding: "utf8",
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /ENCRYPTION_KEY must be 64 hex characters/);
  assert.match(result.stderr, /PORT must be a number/);
  assert.doesNotMatch(result.stderr, /at .*\.js:\d+/, "no stack trace");
});

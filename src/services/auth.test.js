import { createServer } from "node:http";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

const store = new Map();
vi.stubGlobal("localStorage", {
  getItem: (key) => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
});

let reply;
let server;
let authService;

beforeAll(async () => {
  server = createServer((req, res) => {
    if (!reply) return req.socket.destroy();
    res.writeHead(reply.status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(reply.body));
  });
  await new Promise((resolve) => server.listen(0, resolve));
  vi.stubEnv("VITE_API_URL", `http://localhost:${server.address().port}/api`);
  store.set("diginest.localUsers", '[{"password":"plain"}]');
  ({ authService } = await import("./auth"));
});
afterAll(() => server.close());
beforeEach(() => {
  reply = null;
});

test("removes plain-text passwords saved by earlier versions", () => {
  expect(store.has("diginest.localUsers")).toBe(false);
});

test("does not log in or store anything when the server is unreachable", async () => {
  store.clear();
  await expect(authService.login("a@b.com", "anything")).rejects.toThrow("Can't reach the server");
  await expect(authService.register("A", "a@b.com", "anything")).rejects.toThrow("Can't reach the server");
  expect(store.size).toBe(0);
});

test("saves the session after a successful login", async () => {
  reply = { status: 200, body: { token: "t", user: { name: "A" } } };
  await authService.login("a@b.com", "right");
  expect(authService.getToken()).toBe("t");
});

test("keeps the token during an outage but deletes it when rejected", async () => {
  store.set("token", "t");
  await expect(authService.verifyToken()).rejects.toThrow("Can't reach the server");
  expect(authService.getToken()).toBe("t");

  reply = { status: 401, body: { error: "Invalid or expired token" } };
  expect(await authService.verifyToken()).toBe(null);
  expect(authService.getToken()).toBe(null);
});

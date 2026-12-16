// Starts everything for development with one command: `npm run dev`.
//   1. MongoDB: uses the one at MONGODB_URI if it answers; otherwise, for a local
//      address, starts an embedded one that keeps its data in backend/.data/db.
//   2. The backend (node --watch, restarts on save).
//   3. The Vite frontend.
// Options (flags or environment variables):
//   --backend-port 5000  (DEV_BACKEND_PORT)   --web-port 5173  (DEV_WEB_PORT)
//   --mongo-port 27017   (DEV_MONGO_PORT, replaces the port in MONGODB_URI)
//   DEV_EMBEDDED_DB=auto|always|never   DEV_DB_PATH=<folder for the embedded database>
//   Anything after -- goes to Vite, e.g. npm run dev -- -- --host
// Ctrl+C stops everything.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import net from "node:net";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const backend = `${root}backend`;
const windows = process.platform === "win32";

const flag = (name, envName, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  if (process.argv.includes("--") && index > process.argv.indexOf("--")) return process.env[envName] || fallback;
  return (index > 0 && process.argv[index + 1]) || process.env[envName] || fallback;
};

// backend/.env is read by the backend itself; here only MONGODB_URI is needed
function backendEnv(name) {
  if (process.env[name]) return process.env[name];
  const file = `${backend}/.env`;
  if (!existsSync(file)) return undefined;
  const line = readFileSync(file, "utf8").split(/\r?\n/).find((l) => l.trim().startsWith(`${name}=`));
  return line?.slice(line.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "") || undefined;
}

const backendPort = flag("backend-port", "DEV_BACKEND_PORT", "5000");
const webPort = flag("web-port", "DEV_WEB_PORT", "5173");
const mongoPort = flag("mongo-port", "DEV_MONGO_PORT", "");
const viteArgs = process.argv.includes("--") ? process.argv.slice(process.argv.indexOf("--") + 1) : [];
const embedded = (process.env.DEV_EMBEDDED_DB || "auto").toLowerCase();

let mongoUri = backendEnv("MONGODB_URI") || "mongodb://127.0.0.1:27017/diginest";
if (mongoPort) mongoUri = `mongodb://127.0.0.1:${mongoPort}/${new URL(mongoUri.replace(/^mongodb(\+srv)?:/, "http:")).pathname.slice(1) || "diginest"}`;

if (!existsSync(`${backend}/node_modules`) || !existsSync(`${root}node_modules`)) {
  console.error("Install the packages first:\n  npm install\n  npm install --prefix backend");
  process.exit(1);
}

/* Output */

const colours = { mongo: 32, api: 36, web: 35, dev: 33 };
const paint = (name, text) => (process.stdout.isTTY ? `\x1b[${colours[name]}m${text}\x1b[0m` : text);
const log = (name, line) => console.log(`${paint(name, `[${name}]`.padEnd(6))} ${line}`);

const children = [];
function run(name, args, options = {}) {
  const child = spawn(process.execPath, args, { stdio: ["ignore", "pipe", "pipe", ...(options.ipc ? ["ipc"] : [])], ...options });
  for (const stream of [child.stdout, child.stderr]) createInterface({ input: stream }).on("line", (line) => log(name, line));
  child.on("exit", (code, signal) => {
    if (!stopping) {
      log(name, `stopped (${signal || `exit code ${code}`}); stopping everything`);
      stopAll(code || 1);
    }
  });
  children.push({ name, child });
  return child;
}

/* MongoDB */

function canConnect(host, port, timeout = 1500) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const done = (ok) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeout, () => done(false));
    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
  });
}

async function waitFor(host, port, seconds) {
  for (let i = 0; i < seconds * 2; i++) {
    if (await canConnect(host, port, 500)) return true;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

async function prepareDatabase() {
  if (mongoUri.startsWith("mongodb+srv:")) return log("dev", "Using the MongoDB cluster in MONGODB_URI");
  const { hostname, port } = new URL(mongoUri.replace(/^mongodb:/, "http:").replace(/,.*?(\/|$)/, "$1"));
  const host = hostname.replace(/^\[|\]$/g, "");
  const dbPort = Number(port || 27017);
  const local = ["localhost", "127.0.0.1", "::1", "0.0.0.0"].includes(host);

  if (embedded !== "always" && (await canConnect(host, dbPort))) {
    return log("dev", `Using the MongoDB already running at ${host}:${dbPort}`);
  }
  if (embedded === "never" || !local) {
    log("dev", `MongoDB at ${host}:${dbPort} is not answering. Start it, fix MONGODB_URI in backend/.env, or remove DEV_EMBEDDED_DB=never.`);
    process.exit(1);
  }
  log("dev", `No MongoDB on port ${dbPort}; starting the embedded one (the first run downloads it)`);
  run("mongo", ["scripts/embedded-mongo.mjs", String(dbPort)], { cwd: backend, ipc: true });
  if (!(await waitFor("127.0.0.1", dbPort, 180))) {
    log("dev", "MongoDB did not start in time");
    stopAll(1);
  }
}

/* Stopping */

let stopping = false;
async function stopAll(code = 0) {
  if (stopping) return;
  stopping = true;
  const alive = children.filter(({ child }) => child.exitCode === null && child.signalCode === null);
  const exited = (child) => new Promise((resolve) => (child.exitCode !== null || child.signalCode !== null ? resolve() : child.once("exit", resolve)));

  // Servers first; the database last and gently, so it writes its data cleanly
  for (const { name, child } of alive) {
    if (name === "mongo") continue;
    // On Windows, --watch and Vite start child processes of their own, so end the whole tree
    if (windows) spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else child.kill("SIGTERM");
  }
  await Promise.all(alive.filter(({ name }) => name !== "mongo").map(({ child }) => exited(child)));

  const mongo = alive.find(({ name }) => name === "mongo")?.child;
  if (mongo) {
    if (mongo.connected) mongo.send("stop");
    const timer = setTimeout(() => (windows ? spawnSync("taskkill", ["/pid", String(mongo.pid), "/T", "/F"]) : mongo.kill("SIGKILL")), 10_000);
    await exited(mongo);
    clearTimeout(timer);
  }
  process.exit(code);
}
process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));
process.on("SIGHUP", () => stopAll(0));

/* Start */

await prepareDatabase();

const defaultWeb = webPort === "5173";
run("api", ["--watch", "server.js"], {
  cwd: backend,
  env: {
    ...process.env,
    PORT: backendPort,
    MONGODB_URI: mongoUri,
    // Only override backend/.env when the frontend moved to another port
    ...(!defaultWeb && { CLIENT_ORIGIN: `http://localhost:${webPort}` }),
  },
});
run("web", [`${root}node_modules/vite/bin/vite.js`, "--port", webPort, "--strictPort", ...viteArgs], {
  cwd: root,
  env: { ...process.env, ...(backendPort !== "5000" && { VITE_API_URL: `http://localhost:${backendPort}/api` }) },
});

log("dev", `App: http://localhost:${webPort}   API: http://localhost:${backendPort}/api   Docs: http://localhost:${backendPort}/api/docs`);
log("dev", "Press Ctrl+C to stop everything");

// Import this module before reading process.env anywhere else. ES module imports
// run before the importing file's own code, so calling dotenv.config() in
// server.js would be too late for modules that read the environment on load.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });

const problems = [];
const check = (ok, message) => ok || problems.push(message);

const {
  ENCRYPTION_KEY = "",
  NODE_ENV = "development",
  MONGODB_URI = "mongodb://127.0.0.1:27017/diginest",
  PORT = "5000",
  TRUST_PROXY = "0",
  SMTP_URL = "",
} = process.env;

const isUrl = (value, protocols) => {
  try {
    return protocols.includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

check(
  /^[0-9a-f]{64}$/i.test(ENCRYPTION_KEY),
  `ENCRYPTION_KEY must be 64 hex characters (it is ${ENCRYPTION_KEY ? `${ENCRYPTION_KEY.length} characters` : "missing"}). Generate one with:\n    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`,
);
check(/^mongodb(\+srv)?:\/\//.test(MONGODB_URI), "MONGODB_URI must start with mongodb:// or mongodb+srv://");
check(/^\d+$/.test(PORT) && Number(PORT) > 0 && Number(PORT) < 65536, `PORT must be a number from 1 to 65535 (got "${PORT}")`);
check(/^\d+$/.test(TRUST_PROXY), `TRUST_PROXY must be a whole number of proxies, such as 0 or 1 (got "${TRUST_PROXY}")`);
check(!SMTP_URL || isUrl(SMTP_URL, ["smtp:", "smtps:"]), "SMTP_URL must look like smtps://user:password@smtp.example.com");

// Whole-number settings with a default and a smallest allowed value
const number = (name, fallback, min = 0) => {
  const value = process.env[name] || String(fallback);
  check(/^\d+$/.test(value) && Number(value) >= min, `${name} must be a whole number of at least ${min} (got "${value}")`);
  return Number(value);
};
const flag = (name, fallback) => {
  const value = (process.env[name] || String(fallback)).toLowerCase();
  check(value === "true" || value === "false", `${name} must be true or false (got "${value}")`);
  return value === "true";
};
const RATE_LIMIT_STORE = (process.env.RATE_LIMIT_STORE || (NODE_ENV === "production" ? "mongo" : "memory")).toLowerCase();
check(["memory", "mongo"].includes(RATE_LIMIT_STORE), `RATE_LIMIT_STORE must be memory or mongo (got "${RATE_LIMIT_STORE}")`);
const scale = {
  // memory counts per server; mongo shares counts between all instances
  RATE_LIMIT_STORE,
  // Background jobs (reminder emails). Turn off on web instances if a separate worker runs them.
  RUN_JOBS: flag("RUN_JOBS", true),
  JOB_INTERVAL_MINUTES: number("JOB_INTERVAL_MINUTES", 60, 1),
  MONGO_MAX_POOL: number("MONGO_MAX_POOL", 20, 1),
  MONGO_MIN_POOL: number("MONGO_MIN_POOL", 0),
  MONGO_TIMEOUT_MS: number("MONGO_TIMEOUT_MS", 8000, 1000),
  MONGO_SOCKET_TIMEOUT_MS: number("MONGO_SOCKET_TIMEOUT_MS", 45000, 1000),
  MONGO_RETRY_WRITES: flag("MONGO_RETRY_WRITES", true),
};

const PRODUCTION = NODE_ENV === "production";
const DIST = fileURLToPath(new URL("../../dist", import.meta.url));
// In production the backend also serves the built frontend, so the whole site runs on one port
const SERVE_FRONTEND = process.env.SERVE_FRONTEND ? process.env.SERVE_FRONTEND === "true" : PRODUCTION && existsSync(`${DIST}/index.html`);

const origins = (process.env.CLIENT_ORIGIN || (SERVE_FRONTEND ? `http://localhost:${PORT}` : "http://localhost:5173"))
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""));
for (const origin of origins) check(isUrl(origin, ["http:", "https:"]), `CLIENT_ORIGIN must be a web address such as http://localhost:5173 (got "${origin}")`);

if (problems.length) {
  const message = `DigiNest can't start. Fix these settings in backend/.env (see backend/.env.example):\n${problems.map((p) => `  - ${p}`).join("\n")}`;
  // Tests import the app and expect an exception; the server prints a clean message instead of a stack trace
  if (NODE_ENV === "test") throw new Error(message);
  console.error(`\n${message}\n`);
  process.exit(1);
}

const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

export const env = {
  ENCRYPTION_KEY,
  NODE_ENV,
  PRODUCTION,
  VERSION: packageJson.version,
  MONGODB_URI,
  PORT: Number(PORT),
  CLIENT_ORIGINS: origins,
  // Used for links in emails and shares
  APP_URL: origins[0],
  // How many proxies sit in front of the server, such as 1 on most hosting services
  TRUST_PROXY: Number(TRUST_PROXY),
  SMTP_URL,
  MAIL_FROM: process.env.MAIL_FROM || "DigiNest <no-reply@localhost>",
  AI_ENABLED: Boolean(process.env.ANTHROPIC_API_KEY),
  SERVE_FRONTEND,
  DIST,
  // Logs one line per API request; on by default while developing
  LOG_REQUESTS: process.env.LOG_REQUESTS ? process.env.LOG_REQUESTS === "true" : NODE_ENV === "development",
  ...scale,
};

// Settings that start fine but cause trouble once real people use the site
if (PRODUCTION && NODE_ENV !== "test") {
  const local = (origin) => /^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(origin);
  const warnings = [
    !process.env.CLIENT_ORIGIN && "CLIENT_ORIGIN is not set, so links in emails point at localhost.",
    origins.some((o) => o.startsWith("http:") && !local(o)) && "CLIENT_ORIGIN uses http://. Login cookies are Secure in production, so the site needs https://.",
    !SMTP_URL && "SMTP_URL is not set, so emails (verification, password reset, reminders) are only printed in the log.",
    TRUST_PROXY === "0" && "TRUST_PROXY is 0. Behind a hosting proxy, set it to 1 or every visitor shares one rate limit.",
  ].filter(Boolean);
  for (const warning of warnings) console.warn(`! ${warning}`);
}

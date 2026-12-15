// Import this module before reading process.env anywhere else. ES module imports
// run before the importing file's own code, so calling dotenv.config() in
// server.js would be too late for modules that read the environment on load.
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });

const { ENCRYPTION_KEY = "" } = process.env;

if (!/^[0-9a-f]{64}$/i.test(ENCRYPTION_KEY)) {
  throw new Error(
    "ENCRYPTION_KEY must be set in backend/.env to 64 hex characters. Generate one with: " +
      `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`,
  );
}

const origins = (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",").map((origin) => origin.trim());

export const env = {
  ENCRYPTION_KEY,
  PRODUCTION: process.env.NODE_ENV === "production",
  MONGODB_URI: process.env.MONGODB_URI || "mongodb://localhost:27017/diginest",
  PORT: process.env.PORT || 5000,
  CLIENT_ORIGINS: origins,
  // Used for links in emails and shares
  APP_URL: origins[0],
  // How many proxies sit in front of the server, such as 1 on most hosting services
  TRUST_PROXY: Number(process.env.TRUST_PROXY) || 0,
  SMTP_URL: process.env.SMTP_URL || "",
  MAIL_FROM: process.env.MAIL_FROM || "DigiNest <no-reply@localhost>",
  AI_ENABLED: Boolean(process.env.ANTHROPIC_API_KEY),
};

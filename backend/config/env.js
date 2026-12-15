// Import this module before reading process.env anywhere else. ES module imports
// run before the importing file's own code, so calling dotenv.config() in
// server.js would be too late for modules that read the environment on load.
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const PLACEHOLDER_SECRETS = [
  "your_super_secret_jwt_key_change_in_production",
  "your_secret_key",
  "diginest_dev_secret_change_me",
];

const { JWT_SECRET } = process.env;

if (!JWT_SECRET || JWT_SECRET.length < 32 || PLACEHOLDER_SECRETS.includes(JWT_SECRET)) {
  throw new Error(
    "JWT_SECRET must be set in backend/.env to a random value of at least 32 characters. Generate one with: " +
      `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`,
  );
}

export const env = {
  JWT_SECRET,
  MONGODB_URI: process.env.MONGODB_URI || "mongodb://localhost:27017/diginest",
  PORT: process.env.PORT || 5000,
  CLIENT_ORIGINS: (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",").map((origin) => origin.trim()),
};

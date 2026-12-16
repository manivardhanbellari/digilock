// A local MongoDB for development, for people who don't have MongoDB installed.
// Data is kept in backend/.data/db (or DEV_DB_PATH), so it survives restarts.
// Usage: node scripts/embedded-mongo.mjs [port]   (started by `npm run dev` in the project folder)
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server";

const port = Number(process.argv[2] || 27017);
const dbPath = process.env.DEV_DB_PATH || fileURLToPath(new URL("../.data/db", import.meta.url));
mkdirSync(dbPath, { recursive: true });

// The first run downloads the MongoDB server once (about 100 MB)
const mongo = new MongoMemoryServer({ instance: { dbPath, port, storageEngine: "wiredTiger", launchTimeout: 60_000 } });
try {
  await mongo.start(true);
} catch (error) {
  console.error(`Could not start MongoDB on port ${port}: ${error.message}`);
  process.exit(1);
}
console.log(`MongoDB ready on 127.0.0.1:${port} (data in ${dbPath})`);

let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  // Keep the data folder
  await mongo.stop({ doCleanup: false }).catch(() => {});
  process.exit(0);
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
process.on("message", (message) => message === "stop" && stop());
process.on("disconnect", stop);

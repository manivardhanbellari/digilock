// Deletes the whole database in MONGODB_URI. For development only.
// Usage: npm run db:reset   (then npm run db:seed for demo data)
import mongoose from "mongoose";
import { env } from "../config/env.js";

if (env.PRODUCTION) {
  console.error("Refusing to reset the database with NODE_ENV=production.");
  process.exit(1);
}
const { hostname } = new URL(env.MONGODB_URI.replace(/^mongodb(\+srv)?:/, "http:").replace(/,.*?(\/|$)/, "$1"));
if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(hostname) && !process.argv.includes("--force")) {
  console.error(`Refusing to reset a database that isn't on this computer (${hostname}). Pass --force if you really mean it.`);
  process.exit(1);
}

await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
const name = mongoose.connection.name;
await mongoose.connection.dropDatabase();
await mongoose.disconnect();
console.log(`Deleted the "${name}" database. Run npm run db:seed for demo data.`);

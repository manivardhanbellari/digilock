import mongoose from "mongoose";
import { env } from "./env.js";

// Hides the password when printing the address
const safeUri = (uri) => uri.replace(/\/\/[^@/]*@/, "//***@");

// Each instance opens up to maxPoolSize connections; keep instances x pool under the
// database's connection limit (500 on the Atlas free tier).
export const connectOptions = () => ({
  maxPoolSize: env.MONGO_MAX_POOL,
  minPoolSize: env.MONGO_MIN_POOL,
  serverSelectionTimeoutMS: env.MONGO_TIMEOUT_MS,
  socketTimeoutMS: env.MONGO_SOCKET_TIMEOUT_MS,
  retryWrites: env.MONGO_RETRY_WRITES,
});

export async function connectDB() {
  try {
    await mongoose.connect(env.MONGODB_URI, connectOptions());
    console.log(`✓ MongoDB connected (${mongoose.connection.name})`);
  } catch (error) {
    console.error(`✗ MongoDB connection to ${safeUri(env.MONGODB_URI)} failed: ${error.message}`);
    if (!env.PRODUCTION) {
      console.error("  Start MongoDB, or run `npm run dev` in the project folder, which starts a local database for you.");
    }
    process.exit(1);
  }
}

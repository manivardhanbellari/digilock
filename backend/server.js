import mongoose from "mongoose";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";
import { sendDueReminders } from "./lib/reminders.js";

await connectDB();

// Reminder emails. Each one is claimed in the database before it is sent, so any number
// of instances may run this. The random delay spreads instances apart.
// RUN_JOBS=false turns it off here, for example when one separate worker runs it.
let jobTimer = null;
function scheduleJobs(first) {
  const interval = env.JOB_INTERVAL_MINUTES * 60_000;
  const delay = first ? 5_000 + Math.random() * 25_000 : interval * (0.9 + Math.random() * 0.2);
  jobTimer = setTimeout(async () => {
    try {
      await sendDueReminders();
    } catch (error) {
      console.error("Reminder job failed:", error);
    }
    scheduleJobs(false);
  }, delay);
  jobTimer.unref();
}
if (env.RUN_JOBS) scheduleJobs(true);

const server = createApp().listen(env.PORT, () => {
  console.log(`✓ Server running on http://localhost:${env.PORT}`);
  console.log(`  API docs: http://localhost:${env.PORT}/api/docs`);
  if (env.SERVE_FRONTEND) console.log(`  Serving the built frontend from ${env.DIST}`);
  console.log(`  Rate limits: ${env.RATE_LIMIT_STORE}; background jobs: ${env.RUN_JOBS ? "on" : "off"}`);
});

server.on("error", (error) => {
  console.error(error.code === "EADDRINUSE" ? `✗ Port ${env.PORT} is already in use. Stop the other server or set PORT.` : error);
  process.exit(1);
});

// Finish requests in progress, then close the database, so deploys and restarts lose nothing
let stopping = false;
async function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  console.log(`${signal} received, shutting down...`);
  clearTimeout(jobTimer);
  const force = setTimeout(() => process.exit(1), 8000);
  force.unref();
  server.closeIdleConnections();
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  process.exit(0);
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

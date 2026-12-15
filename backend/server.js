import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";
import { startReminderJob } from "./lib/reminders.js";

await connectDB();
startReminderJob();

createApp().listen(env.PORT, () => {
  console.log(`✓ Server running on http://localhost:${env.PORT}`);
});

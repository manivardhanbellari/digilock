import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { HttpError } from "./lib/http.js";
import { requireAppHeader } from "./middleware/auth.js";
import accountRoutes from "./routes/account.js";
import authRoutes from "./routes/auth.js";
import documentRoutes from "./routes/documents.js";
import lifeEventRoutes from "./routes/lifeEvents.js";
import peopleRoutes from "./routes/people.js";
import publicRoutes from "./routes/public.js";
import reminderRoutes from "./routes/reminders.js";
import shareRoutes from "./routes/shares.js";

// A fresh app per call keeps the server and tests independent.
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY);
  app.use(cors({ origin: env.CLIENT_ORIGINS, credentials: true }));
  app.use(express.json());
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use("/api", requireAppHeader);

  app.get("/api/health", (req, res) => res.json({ status: "Server is running", ai: env.AI_ENABLED }));
  app.use("/api/auth", authRoutes);
  app.use("/api/account", accountRoutes);
  app.use("/api/documents", documentRoutes);
  app.use("/api/shares", shareRoutes);
  app.use("/api/public", publicRoutes);
  app.use("/api", lifeEventRoutes);
  app.use("/api", reminderRoutes);
  app.use("/api", peopleRoutes);
  app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

  // Express identifies error handlers by their four arguments.
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    if (error instanceof HttpError) return res.status(error.status).json({ error: error.message, code: error.code });
    // Errors from Express itself, such as malformed JSON
    if (error.status >= 400 && error.status < 500) return res.status(error.status).json({ error: "Invalid request" });
    console.error("Unhandled error:", error);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  });

  return app;
}

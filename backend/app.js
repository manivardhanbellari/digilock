import compression from "compression";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env.js";
import { HttpError } from "./lib/http.js";
import { openapi } from "./openapi/index.js";
import { requireAppHeader } from "./middleware/auth.js";
import { frontend, requestId, securityHeaders } from "./middleware/platform.js";
import accountRoutes from "./routes/account.js";
import assistantRoutes from "./routes/assistant.js";
import authRoutes from "./routes/auth.js";
import documentRoutes from "./routes/documents.js";
import lifeEventRoutes from "./routes/lifeEvents.js";
import peopleRoutes from "./routes/people.js";
import profileRoutes, { checklistRouter } from "./routes/profile.js";
import publicRoutes from "./routes/public.js";
import reminderRoutes from "./routes/reminders.js";
import shareRoutes from "./routes/shares.js";

const started = Date.now();

async function databaseOk() {
  if (mongoose.connection.readyState !== 1) return false;
  try {
    await Promise.race([mongoose.connection.db.admin().ping(), new Promise((_, reject) => setTimeout(reject, 2000))]);
    return true;
  } catch {
    return false;
  }
}

// "Try it out" sends the app header and the session cookie, like the real frontend
const docsOptions = {
  customSiteTitle: "DigiNest API",
  customCss: ".swagger-ui .topbar { display: none }",
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    tryItOutEnabled: true,
    requestInterceptor: (request) => {
      request.headers["X-Requested-With"] = "DigiNest";
      request.credentials = "include";
      return request;
    },
  },
};

// A fresh app per call keeps the server and tests independent.
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY);
  app.use(requestId);
  app.use(securityHeaders);
  app.use(compression());
  app.use(cors({ origin: env.CLIENT_ORIGINS, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  // Documentation is read-only, so it comes before the app header check
  app.get("/api/openapi.json", (req, res) => res.json(openapi));
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openapi, docsOptions));
  app.use("/api", requireAppHeader);

  app.get("/api/health", async (req, res) => {
    const db = (await databaseOk()) ? "ok" : "down";
    res.status(db === "ok" ? 200 : 503).json({
      status: db === "ok" ? "ok" : "degraded", db, ai: env.AI_ENABLED, version: env.VERSION, uptime: Math.round((Date.now() - started) / 1000),
    });
  });
  app.use("/api/auth", authRoutes);
  app.use("/api/account", accountRoutes);
  app.use("/api/assistant", assistantRoutes);
  app.use("/api/documents", documentRoutes);
  app.use("/api/shares", shareRoutes);
  app.use("/api/public", publicRoutes);
  app.use("/api/profile", profileRoutes);
  app.use("/api/checklists", checklistRouter);
  app.use("/api", lifeEventRoutes);
  app.use("/api", reminderRoutes);
  app.use("/api", peopleRoutes);
  app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));
  if (env.SERVE_FRONTEND) app.use(frontend());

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

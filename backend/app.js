import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import authRoutes from "./routes/auth.js";

// A fresh app per call keeps the server and tests independent.
export function createApp() {
  const app = express();

  app.use(cors({ origin: env.CLIENT_ORIGINS, credentials: true }));
  app.use(express.json());

  app.use("/api/auth", authRoutes);

  app.get("/api/health", (req, res) => {
    res.json({ status: "Server is running" });
  });

  // Express identifies error handlers by their four arguments.
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    if (error.status >= 400 && error.status < 500) {
      return res.status(error.status).json({ error: "Invalid request" });
    }
    console.error("Unhandled error:", error);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  });

  return app;
}

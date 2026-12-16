import { randomUUID } from "node:crypto";
import express from "express";
import helmet from "helmet";
import { env } from "../config/env.js";

// Tags each request with an id (kept from a proxy's X-Request-Id when it looks safe),
// returns it in a header, and in development logs one short line per API request.
export function requestId(req, res, next) {
  const incoming = req.headers["x-request-id"];
  req.id = typeof incoming === "string" && /^[\w-]{8,64}$/.test(incoming) ? incoming : randomUUID();
  res.set("X-Request-Id", req.id);
  if (env.LOG_REQUESTS && req.originalUrl.startsWith("/api")) {
    const started = process.hrtime.bigint();
    res.on("finish", () => {
      const ms = Number(process.hrtime.bigint() - started) / 1e6;
      // The path only: queries can hold search text
      console.log(`${req.method} ${req.originalUrl.split("?")[0]} ${res.statusCode} ${ms.toFixed(0)}ms`);
    });
  }
  next();
}

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      // Swagger UI and React set inline styles
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      // Document previews and QR codes are blob: and data: URLs
      imgSrc: ["'self'", "data:", "blob:"],
      frameSrc: ["'self'", "blob:"],
      objectSrc: ["'none'"],
      fontSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
      workerSrc: ["'self'", "blob:"],
      manifestSrc: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
  // The dev frontend (another port on the same site) may load API responses
  crossOriginResourcePolicy: { policy: "same-site" },
  strictTransportSecurity: env.PRODUCTION,
});

// Serves the built frontend from ../dist, and index.html for app routes (SPA fallback)
export function frontend() {
  const router = express.Router();
  router.use(
    express.static(env.DIST, {
      index: false,
      setHeaders(res, path) {
        // Built assets have hashed names; everything else must be checked each time
        res.set("Cache-Control", /[\\/]assets[\\/]/.test(path) ? "public, max-age=31536000, immutable" : "no-cache");
      },
    }),
  );
  router.get(/^(?!\/api(\/|$)).*/, (req, res, next) => {
    if (!req.accepts("html")) return next();
    res.set("Cache-Control", "no-cache");
    res.sendFile("index.html", { root: env.DIST });
  });
  return router;
}

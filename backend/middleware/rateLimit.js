import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";
import { MongoStore } from "../lib/store/mongoRateLimit.js";

// Limits are per IP address. If you deploy behind a proxy, set
// TRUST_PROXY in .env, or every visitor will share one limit.
// With RATE_LIMIT_STORE=mongo (the default in production) counts live in MongoDB,
// so they hold across several server instances. `name` must be unique per limiter.
export function limiter(name, options, store = env.RATE_LIMIT_STORE) {
  return rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    ...(store === "mongo" && { store: new MongoStore({ prefix: name }), passOnStoreError: true }),
    ...options,
  });
}

const simple = (name, limit, minutes, options = {}) =>
  limiter(name, {
    windowMs: minutes * 60 * 1000,
    limit,
    message: { error: `Too many attempts. Please try again in ${minutes} minutes.` },
    ...options,
  });

// Only failed attempts count, so normal use is never blocked.
export const loginLimiter = simple("login", 10, 15, { skipSuccessfulRequests: true });
export const registerLimiter = simple("register", 20, 15);
export const emailLimiter = simple("email", 10, 15);
export const publicLimiter = simple("public", 60, 15);
export const aiLimiter = simple("ai", 30, 60, { keyGenerator: (req) => String(req.userId) });

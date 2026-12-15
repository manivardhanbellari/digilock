import { rateLimit } from "express-rate-limit";

// Limits are per IP address. If you deploy behind a proxy, set
// TRUST_PROXY in .env, or every visitor will share one limit.
const limiter = (limit, minutes, options = {}) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: `Too many attempts. Please try again in ${minutes} minutes.` },
    ...options,
  });

// Only failed attempts count, so normal use is never blocked.
export const loginLimiter = limiter(10, 15, { skipSuccessfulRequests: true });
export const registerLimiter = limiter(20, 15);
export const emailLimiter = limiter(10, 15);
export const publicLimiter = limiter(60, 15);
export const aiLimiter = limiter(30, 60, { keyGenerator: (req) => String(req.userId) });

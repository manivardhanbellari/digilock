import { rateLimit } from "express-rate-limit";

// Limits are per IP address. If you deploy behind a proxy, set Express's
// "trust proxy" option, or every visitor will share one limit.
const common = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Please try again in 15 minutes." },
};

// Only failed logins count, so normal use is never blocked.
export const loginLimiter = rateLimit({ ...common, limit: 10, skipSuccessfulRequests: true });
export const registerLimiter = rateLimit({ ...common, limit: 20 });

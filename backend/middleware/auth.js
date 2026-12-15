import { env } from "../config/env.js";
import { hashToken, randomToken } from "../lib/crypto.js";
import { fail, handle, HttpError } from "../lib/http.js";
import { Session, User } from "../models/index.js";

const COOKIE = "diginest_session";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const CONFIRMED_MS = 10 * 60 * 1000;

const cookieOptions = { httpOnly: true, secure: env.PRODUCTION, sameSite: "lax", path: "/" };

function readCookie(req) {
  const pair = (req.headers.cookie || "").split("; ").find((part) => part.startsWith(`${COOKIE}=`));
  return pair?.slice(COOKIE.length + 1);
}

export async function startSession(req, res, user) {
  const token = randomToken();
  await Session.create({
    userId: user._id,
    tokenHash: hashToken(token),
    userAgent: (req.headers["user-agent"] || "Unknown device").slice(0, 300),
    ip: req.ip,
    confirmedAt: new Date(),
    expiresAt: new Date(Date.now() + SESSION_MS),
  });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_MS });
}

export const clearSessionCookie = (res) => res.clearCookie(COOKIE, cookieOptions);

export const requireAuth = handle(async (req, res, next) => {
  const token = readCookie(req);
  const session = token && (await Session.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } }));
  const user = session && (await User.findById(session.userId));
  if (!user) fail(401, "Please log in");

  if (Date.now() - session.lastUsedAt > 5 * 60 * 1000) {
    await Session.updateOne({ _id: session._id }, { lastUsedAt: new Date() });
  }
  req.session = session;
  req.user = user;
  req.userId = user._id;
  next();
});

// Invitations and requests are matched by email address, so it must be proven first
export const requireVerifiedEmail = (req, res, next) =>
  next(req.user.emailVerified ? undefined : new HttpError(403, "Please verify your email address first", "EMAIL_NOT_VERIFIED"));

// People who use two-step login confirm a new code before sensitive actions
export const requireRecentConfirmation = (req, res, next) => {
  const recent = req.session.confirmedAt && Date.now() - req.session.confirmedAt < CONFIRMED_MS;
  if (!req.user.twoFactor.enabled || recent) return next();
  next(new HttpError(403, "Please confirm it's you", "CONFIRM_REQUIRED"));
};

// Other websites can't send a custom header without CORS permission, so
// requiring one stops them from using the session cookie (CSRF).
export const requireAppHeader = (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method) || req.headers["x-requested-with"] === "DigiNest") return next();
  next(new HttpError(403, "Invalid request"));
};

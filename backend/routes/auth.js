import bcrypt from "bcryptjs";
import express from "express";
import { env } from "../config/env.js";
import { decryptJson, hashToken, randomToken } from "../lib/crypto.js";
import { email, fail, handle, text } from "../lib/http.js";
import { sendMail } from "../lib/mail.js";
import { verifyTotp } from "../lib/totp.js";
import { clearSessionCookie, requireAuth, startSession } from "../middleware/auth.js";
import { emailLimiter, loginLimiter, registerLimiter } from "../middleware/rateLimit.js";
import { EmailToken, Session, User } from "../models/index.js";

const router = express.Router();

export const toPublicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  emailVerified: user.emailVerified,
  twoFactorEnabled: user.twoFactor.enabled,
  preferences: user.preferences,
});

export function newPassword(value) {
  if (typeof value !== "string" || value.length < 8) fail(400, "Password must be at least 8 characters long");
  // bcrypt ignores everything after 72 bytes
  if (Buffer.byteLength(value) > 72) fail(400, "Password is too long (maximum 72 bytes)");
  return value;
}

// Compared when no account matches, so a login takes as long either way
const DUMMY_HASH = bcrypt.hashSync("no account has this password", 10);

const deviceHash = (req) => hashToken(req.headers["user-agent"] || "unknown");

async function createEmailToken(user, type, hours) {
  const token = randomToken();
  await EmailToken.deleteMany({ userId: user._id, type });
  await EmailToken.create({ userId: user._id, type, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + hours * 3_600_000) });
  return token;
}

const useEmailToken = (token, type) =>
  EmailToken.findOneAndDelete({ type, tokenHash: hashToken(text(token, "Link")), expiresAt: { $gt: new Date() } });

async function sendVerification(user) {
  const token = await createEmailToken(user, "verify", 24);
  return sendMail(user.email, "Verify your email address", `Open this link within 24 hours to verify your email:\n${env.APP_URL}/verify-email#${token}`);
}

// Accepts an authenticator code or an unused recovery code. The update checks
// the old value again, so one code can't be used by two requests at once.
export async function checkSecondFactor(user, value) {
  const code = typeof value === "string" ? value.replace(/[\s-]/g, "") : "";
  const step = verifyTotp(decryptJson(user.twoFactor.secret), code, user.twoFactor.lastStep);
  const result = step
    ? await User.updateOne({ _id: user._id, "twoFactor.lastStep": { $lt: step } }, { "twoFactor.lastStep": step })
    : await User.updateOne(
        { _id: user._id, "twoFactor.recoveryHashes": hashToken(code.toLowerCase()) },
        { $pull: { "twoFactor.recoveryHashes": hashToken(code.toLowerCase()) } },
      );
  return result.modifiedCount === 1;
}

router.post("/register", registerLimiter, handle(async (req, res) => {
  const name = text(req.body.name, "Name", { max: 100 });
  const address = email(req.body.email);
  const password = newPassword(req.body.password);

  let user;
  try {
    user = await User.create({ name, email: address, password, knownDevices: [deviceHash(req)] });
  } catch (error) {
    if (error.code === 11000) fail(400, "User with this email already exists");
    throw error;
  }
  await sendVerification(user);
  await startSession(req, res, user);
  res.status(201).json({ user: toPublicUser(user) });
}));

router.post("/login", loginLimiter, handle(async (req, res) => {
  const address = email(req.body.email);
  text(req.body.password, "Password", { max: 1000 });
  const user = await User.findOne({ email: address }).select("+password");
  if (!user) {
    await bcrypt.compare(req.body.password, DUMMY_HASH);
    fail(401, "Invalid email or password");
  }
  if (!(await user.comparePassword(req.body.password))) fail(401, "Invalid email or password");

  if (user.twoFactor.enabled) {
    if (!req.body.code) return res.json({ twoFactorRequired: true });
    if (!(await checkSecondFactor(user, req.body.code))) fail(401, "That code is not correct");
  }

  const device = deviceHash(req);
  if (!user.knownDevices.includes(device)) {
    await User.updateOne({ _id: user._id }, { $push: { knownDevices: { $each: [device], $slice: -20 } } });
    await sendMail(user.email, "New device login", `Your account was just used to log in from a new device:\n${req.headers["user-agent"]}\n\nIf this wasn't you, reset your password: ${env.APP_URL}/forgot-password`);
  }
  await startSession(req, res, user);
  res.json({ user: toPublicUser(user) });
}));

router.post("/logout", requireAuth, handle(async (req, res) => {
  await Session.deleteOne({ _id: req.session._id });
  clearSessionCookie(res);
  res.status(204).end();
}));

router.get("/me", requireAuth, (req, res) => res.json({ user: toPublicUser(req.user) }));

router.post("/confirm", requireAuth, loginLimiter, handle(async (req, res) => {
  if (!req.user.twoFactor.enabled || !(await checkSecondFactor(req.user, req.body.code))) fail(400, "That code is not correct");
  await Session.updateOne({ _id: req.session._id }, { confirmedAt: new Date() });
  res.status(204).end();
}));

router.post("/verify-email", emailLimiter, handle(async (req, res) => {
  const token = await useEmailToken(req.body.token, "verify");
  if (!token) fail(400, "This link has expired or was already used");
  await User.updateOne({ _id: token.userId }, { emailVerified: true });
  res.status(204).end();
}));

router.post("/resend-verification", requireAuth, emailLimiter, handle(async (req, res) => {
  if (!req.user.emailVerified && !(await sendVerification(req.user))) fail(503, "The email could not be sent");
  res.status(204).end();
}));

router.post("/forgot-password", emailLimiter, handle(async (req, res) => {
  const user = await User.findOne({ email: email(req.body.email) });
  // Respond first and identically, so the reply never reveals who has an account
  res.status(204).end();
  if (!user) return;
  try {
    const token = await createEmailToken(user, "reset", 1);
    await sendMail(user.email, "Reset your password", `Open this link within 1 hour to choose a new password:\n${env.APP_URL}/reset-password#${token}\n\nIf you didn't ask for this, ignore this email.`);
  } catch (error) {
    console.error("Password reset error:", error);
  }
}));

router.post("/reset-password", emailLimiter, handle(async (req, res) => {
  const password = newPassword(req.body.password);
  const token = await useEmailToken(req.body.token, "reset");
  const user = token && (await User.findById(token.userId));
  if (!user) fail(400, "This link has expired or was already used");
  user.password = password;
  user.emailVerified = true; // the link proves they can read this inbox
  await user.save();
  await Session.deleteMany({ userId: user._id });
  res.status(204).end();
}));

export default router;

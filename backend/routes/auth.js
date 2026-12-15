import express from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { verifyToken } from "../middleware/auth.js";
import { loginLimiter, registerLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

const generateToken = (userId) => jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: "7d" });

const toPublicUser = (user) => ({ id: user._id, name: user.name, email: user.email });

// Requiring strings also stops MongoDB operators such as {"$ne": null} reaching a query.
const isFilledString = (value) => typeof value === "string" && value.trim() !== "";

const sendServerError = (res, label, error) => {
  console.error(`${label} error:`, error);
  res.status(500).json({ error: "Something went wrong. Please try again." });
};

// Register endpoint
router.post("/register", registerLimiter, async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (![name, email, password].every(isFilledString)) {
      return res.status(400).json({ error: "Please provide name, email, and password" });
    }

    // bcrypt ignores everything after 72 bytes
    if (Buffer.byteLength(password) > 72) {
      return res.status(400).json({ error: "Password is too long (maximum 72 bytes)" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ error: "User with this email already exists" });
    }

    const user = new User({ name, email: normalizedEmail, password });
    await user.save();

    res.status(201).json({
      message: "User registered successfully",
      token: generateToken(user._id),
      user: toPublicUser(user),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ error: Object.values(error.errors)[0].message });
    }
    // Two simultaneous sign-ups can both pass the check above
    if (error.code === 11000) {
      return res.status(400).json({ error: "User with this email already exists" });
    }
    sendServerError(res, "Register", error);
  }
});

// Login endpoint
router.post("/login", loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (![email, password].every(isFilledString)) {
      return res.status(400).json({ error: "Please provide email and password" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    res.json({
      message: "Login successful",
      token: generateToken(user._id),
      user: toPublicUser(user),
    });
  } catch (error) {
    sendServerError(res, "Login", error);
  }
});

// Get current user endpoint
router.get("/me", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(401).json({ error: "Account no longer exists" });
    res.json({ user: toPublicUser(user) });
  } catch (error) {
    sendServerError(res, "Current user", error);
  }
});

// Verify token endpoint
router.post("/verify", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(401).json({ error: "Account no longer exists" });
    res.json({ valid: true, user: toPublicUser(user) });
  } catch (error) {
    sendServerError(res, "Verify", error);
  }
});

export default router;

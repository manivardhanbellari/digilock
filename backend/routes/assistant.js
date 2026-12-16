import express from "express";
import { env } from "../config/env.js";
import { claudeEngine } from "../lib/assistant/claude.js";
import { localEngine } from "../lib/assistant/local.js";
import { firstName, loadProfile, starterQuestions } from "../lib/assistant/personal.js";
import { toDateString } from "../lib/assistant/text.js";
import { createToolbox } from "../lib/assistant/tools.js";
import { loadDocuments, accessibleVaults } from "../lib/assistant/vault.js";
import { decryptJson, encryptJson } from "../lib/crypto.js";
import { fail, findOr404, handle, isId, text } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { limiter } from "../middleware/rateLimit.js";
import { Conversation } from "../models/assistant.js";

const MAX_MESSAGES = 60; // kept per conversation; older ones are dropped
const MAX_CONVERSATIONS = 50; // per user; the oldest is deleted
const HISTORY_FOR_MODEL = 20;
const CHUNK_DELAY_MS = env.PRODUCTION || process.env.NODE_ENV !== "test" ? 15 : 0;

const router = express.Router();
router.use(requireAuth);

const chatLimiter = limiter("chat", {
  windowMs: 15 * 60 * 1000,
  limit: 60,
  keyGenerator: (req) => String(req.userId),
  message: { error: "You're sending messages very quickly. Please wait a few minutes." },
});

const engineFor = (user) => (env.AI_ENABLED && user.preferences.aiEnabled ? "claude" : "local");
const readSecret = (conversation) => decryptJson(conversation.secret);
const summary = (conversation) => {
  const { title } = readSecret(conversation);
  return { id: conversation._id, title, messageCount: conversation.messageCount, updatedAt: conversation.updatedAt };
};

const ownDocuments = async (req) => loadDocuments(req, (await accessibleVaults(req.user)).slice(0, 1));

// Which engine answers, and starter questions based on the user's own documents and profile
router.get("/status", handle(async (req, res) => {
  const [docs, profile] = await Promise.all([ownDocuments(req), loadProfile(req.userId)]);
  res.json({
    engine: engineFor(req.user),
    aiAvailable: env.AI_ENABLED,
    aiEnabled: req.user.preferences.aiEnabled,
    name: firstName(req.user.name),
    suggestions: starterQuestions(docs, profile),
  });
}));

router.get("/conversations", handle(async (req, res) => {
  const list = await Conversation.find({ userId: req.userId }).sort({ updatedAt: -1 }).limit(MAX_CONVERSATIONS);
  res.json({ conversations: list.map(summary) });
}));

router.get("/conversations/:id", handle(async (req, res) => {
  const conversation = await findOr404(Conversation, req.params.id, { userId: req.userId }, "Conversation");
  const { title, messages } = readSecret(conversation);
  res.json({ conversation: { id: conversation._id, title, messages, updatedAt: conversation.updatedAt } });
}));

router.delete("/conversations/:id", handle(async (req, res) => {
  const conversation = await findOr404(Conversation, req.params.id, { userId: req.userId }, "Conversation");
  await conversation.deleteOne();
  res.status(204).end();
}));

router.delete("/conversations", handle(async (req, res) => {
  await Conversation.deleteMany({ userId: req.userId });
  res.status(204).end();
}));

// A line about the user for the AI engine: first name, life stage and goals (no document data)
function describeUser(user, profile) {
  const parts = [`The user's first name is ${firstName(user.name)}.`];
  if (profile?.lifeStage) parts.push(`Life stage: ${profile.lifeStage.replace(/_/g, " ")}.`);
  if (profile?.goals?.length) parts.push(`Goals: ${profile.goals.map((g) => g.replace(/_/g, " ")).join(", ")}.`);
  if (profile?.state) parts.push(`State: ${profile.state}.`);
  return parts.join(" ");
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * POST /chat { conversationId?, message } streams Server-Sent Events:
 *   start    { conversationId|null, engine }
 *   activity { tool, label }           a tool is running
 *   delta    { text }                  more reply text
 *   done     { conversationId, messageId, engine, text, cards, actions, sources, suggestions }
 *   error    { error }
 */
router.post("/chat", chatLimiter, handle(async (req, res) => {
  const message = text(req.body?.message, "Message", { max: 2000 });
  const { conversationId } = req.body;
  if (conversationId !== undefined && conversationId !== null && !isId(conversationId)) fail(404, "Conversation not found");
  const conversation = conversationId ? await findOr404(Conversation, conversationId, { userId: req.userId }, "Conversation") : null;
  const stored = conversation ? readSecret(conversation) : { title: message.replace(/\s+/g, " ").slice(0, 80), messages: [] };

  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    // no-transform keeps compression middleware from buffering the stream
    "Cache-Control": "no-store, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  let closed = false;
  res.on("close", () => {
    closed = true;
  });
  const send = (event, data) => {
    if (closed) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    res.flush?.();
  };

  let engine = engineFor(req.user);
  send("start", { conversationId: conversation?._id ?? null, engine });
  let toolbox;
  let profile = null;
  const runLocal = async (prefix = "") => {
    const answer = await localEngine(message, toolbox, { pending: stored.pending, name: req.user.name, profile });
    const full = prefix + answer.text;
    // Stream in small pieces so both engines look the same in the chat
    const pieces = full.match(/\S+\s*|\s+/g) || [];
    for (let i = 0; i < pieces.length; i += 3) {
      send("delta", { text: pieces.slice(i, i + 3).join("") });
      if (CHUNK_DELAY_MS && !closed) await pause(CHUNK_DELAY_MS);
    }
    return { text: full, suggestions: answer.suggestions, pending: answer.pending };
  };

  let answer;
  try {
    toolbox = await createToolbox(req, { onActivity: (tool, label) => send("activity", { tool, label }) });
    profile = await loadProfile(req.userId);
    if (engine === "claude") {
      let streamed = false;
      try {
        answer = await claudeEngine({
          history: stored.messages.slice(-HISTORY_FOR_MODEL),
          message,
          toolbox,
          today: toDateString(new Date()),
          about: describeUser(req.user, profile),
          emit: (event, data) => {
            streamed = true;
            send(event, data);
          },
        });
        if (!answer.text) throw new Error("Empty answer");
      } catch (error) {
        console.error("Assistant AI engine failed:", error.message);
        if (streamed) throw error;
        engine = "local";
        answer = await runLocal("_The AI service isn't available right now, so I answered on this server._\n\n");
      }
    } else {
      answer = await runLocal();
    }
  } catch (error) {
    console.error("Assistant failed:", error);
    send("error", { error: "Something went wrong while answering. Please try again." });
    return res.end();
  }

  try {
    const { cards, actions, sources } = toolbox.collected;
    // Every reply ends with tap-to-send suggestions
    let suggestions = [...new Set([...(answer.suggestions || []), ...toolbox.collected.suggestions])].filter((s) => s !== message).slice(0, 4);
    if (!suggestions.length) suggestions = starterQuestions(await toolbox.documents(), profile).filter((s) => s !== message).slice(0, 3);
    stored.pending = answer.pending || null;
    const reply = {
      role: "assistant", text: answer.text, cards, actions, sources: [...sources.values()], suggestions, engine, at: new Date(),
    };
    stored.messages = [...stored.messages, { role: "user", text: message, at: new Date() }, reply].slice(-MAX_MESSAGES);
    const saved = conversation || new Conversation({ userId: req.userId });
    saved.secret = encryptJson(stored);
    saved.messageCount = stored.messages.length;
    await saved.save();
    if (!conversation) {
      const old = await Conversation.find({ userId: req.userId }).sort({ updatedAt: -1 }).skip(MAX_CONVERSATIONS).select("_id");
      if (old.length) await Conversation.deleteMany({ _id: { $in: old.map((c) => c._id) } });
    }
    send("done", { conversationId: saved._id, ...reply });
  } catch (error) {
    console.error("Assistant could not save the chat:", error);
    send("error", { error: "Your chat couldn't be saved. Please try again." });
  }
  res.end();
}));

export default router;

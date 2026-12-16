// Personal profile (onboarding answers), "For you" recommendations and life-event checklists.
import express from "express";
import { decryptJson, encryptJson } from "../lib/crypto.js";
import { fail, handle, integer, text } from "../lib/http.js";
import { DOCUMENT_TYPES, GOALS, HAVE_GRID, INDIAN_STATES, LEAD_TIMES, LIFE_STAGES } from "../lib/personalization/catalog.js";
import { CHECKLISTS, getChecklist, matchChecklist, VERIFY_NOTE } from "../lib/personalization/checklists.js";
import { DEFAULT_PROFILE, parseProfileUpdate } from "../lib/personalization/profile.js";
import { buildRecommendations, goalProgress, vaultCompleteness } from "../lib/personalization/recommendations.js";
import { requireAuth } from "../middleware/auth.js";
import { Document, EmergencyContact } from "../models/index.js";
import { Profile } from "../models/profile.js";

export async function loadProfile(userId) {
  const record = await Profile.findOne({ userId });
  const profile = record?.secret ? { ...structuredClone(DEFAULT_PROFILE), ...decryptJson(record.secret) } : structuredClone(DEFAULT_PROFILE);
  return { record, profile, completed: Boolean(record?.completed) };
}

const vaultDocuments = async (userId) =>
  (await Document.find({ userId }).select("title category expiryDate").lean()).map((d) => ({ id: String(d._id), title: d.title, category: d.category, expiryDate: d.expiryDate || null }));

// ---------- /api/profile ----------
const router = express.Router();
router.use(requireAuth);

router.get("/", handle(async (req, res) => {
  const { profile, completed } = await loadProfile(req.userId);
  res.json({ profile, completed });
}));

router.get("/options", (req, res) => {
  res.json({
    lifeStages: LIFE_STAGES,
    goals: GOALS,
    states: INDIAN_STATES,
    leadTimes: LEAD_TIMES,
    documents: HAVE_GRID.map((id) => {
      const { label, category, icon } = DOCUMENT_TYPES.find((t) => t.id === id);
      return { id, label, category, icon };
    }),
  });
});

router.put("/", handle(async (req, res) => {
  const { profile: current, completed: wasCompleted } = await loadProfile(req.userId);
  const { profile, completed } = parseProfileUpdate(req.body, current);
  const update = { secret: encryptJson(profile) };
  if (completed !== undefined) {
    update.completed = completed;
    if (completed && !wasCompleted) update.completedAt = new Date();
  }
  const record = await Profile.findOneAndUpdate({ userId: req.userId }, { $set: update }, { upsert: true, returnDocument: "after" });
  res.json({ profile, completed: record.completed });
}));

router.get("/recommendations", handle(async (req, res) => {
  const [{ record, profile, completed }, documents, emergencyContacts] = await Promise.all([
    loadProfile(req.userId), vaultDocuments(req.userId), EmergencyContact.countDocuments({ ownerId: req.userId }),
  ]);
  const now = new Date();
  const recommendations = buildRecommendations({
    profile, completed, documents, now,
    dismissed: record?.dismissed || [],
    account: { emailVerified: req.user.emailVerified, twoFactorEnabled: req.user.twoFactor.enabled, emergencyContacts },
  });
  const goals = goalProgress(profile, documents, now).map(({ slug, title, progress }) => ({ slug, title, progress }));
  res.json({ recommendations, goals, completed, lifeStage: profile.lifeStage, state: profile.state, completeness: vaultCompleteness(profile, documents, now) });
}));

router.post("/recommendations/:id/dismiss", handle(async (req, res) => {
  const id = text(req.params.id, "Suggestion", { max: 120 });
  if (!/^[a-z0-9:_-]+$/i.test(id)) fail(400, "Suggestion is not valid");
  const days = req.body?.days === undefined || req.body.days === null ? null : integer(req.body.days, "Days", 1, 365);
  const until = days ? new Date(Date.now() + days * 86_400_000) : null;
  const record = (await Profile.findOne({ userId: req.userId })) || new Profile({ userId: req.userId });
  // Keep the list small: drop this id and any snoozes that have run out
  record.dismissed = record.dismissed.filter((d) => d.id !== id && (!d.until || d.until > new Date())).slice(-199);
  record.dismissed.push({ id, until });
  await record.save();
  res.json({ id, until });
}));

router.delete("/recommendations/dismissed", handle(async (req, res) => {
  await Profile.updateOne({ userId: req.userId }, { $set: { dismissed: [] } });
  res.status(204).end();
}));

export default router;

// ---------- /api/checklists ----------
export const checklistRouter = express.Router();
checklistRouter.use(requireAuth);

async function matchedChecklists(userId) {
  const [{ profile }, documents] = await Promise.all([loadProfile(userId), vaultDocuments(userId)]);
  const now = new Date();
  return { profile, match: (list) => ({ ...matchChecklist(list, documents, { now, said: profile.documentsHave }), forYou: profile.goals.includes(list.slug) }) };
}

checklistRouter.get("/", handle(async (req, res) => {
  const { profile, match } = await matchedChecklists(req.userId);
  const checklists = CHECKLISTS.map(match).sort((a, b) => Number(b.forYou) - Number(a.forYou));
  res.json({ checklists, goals: profile.goals, verifyNote: VERIFY_NOTE });
}));

checklistRouter.get("/:slug", handle(async (req, res) => {
  const list = getChecklist(req.params.slug) || fail(404, "Checklist not found");
  const { match } = await matchedChecklists(req.userId);
  res.json({ checklist: match(list) });
}));

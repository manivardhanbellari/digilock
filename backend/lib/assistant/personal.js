// Personal touches: the user's onboarding profile (if the personalization
// module is present) and starter questions built from their own vault.
import { decryptJson } from "../crypto.js";

const GOAL_QUESTIONS = {
  passport: "What do I need for a passport application?",
  home_loan: "What do I need for a home loan?",
  property_purchase: "What do I need to buy a property?",
  marriage: "What do I need for marriage registration?",
  newborn: "We had a baby. What do I need to do now?",
  vehicle_purchase: "What do I need to buy a vehicle?",
  driving_licence: "How do I get a driving licence?",
  job_change: "What do I need when I change jobs?",
  retirement: "What do I need for retirement and pension?",
  education_abroad: "What do I need to study abroad?",
  college_admission: "What do I need for college admission?",
  school_admission: "What do I need for my child's school admission?",
  death_in_family: "What do I need after a death in the family?",
};
const STAGE_QUESTIONS = {
  student: "How do I apply for a PAN card?",
  working: "How do I transfer my PF when I change jobs?",
  self_employed: "How do I link PAN with Aadhaar?",
  homemaker: "How do I update the address on my Aadhaar?",
  retired: "What do I need for retirement and pension?",
};
export const goalQuestion = (goal) => GOAL_QUESTIONS[goal];

// The decrypted profile, or null when there is none (or the module isn't installed)
export async function loadProfile(userId) {
  try {
    const { Profile } = await import("../../models/profile.js");
    const profile = await Profile.findOne({ userId });
    return profile?.secret ? decryptJson(profile.secret) : null;
  } catch {
    return null;
  }
}

export const firstName = (name = "") => name.trim().split(/\s+/)[0] || "";

// Up to 5 starter questions, most relevant first
export function starterQuestions(docs, profile) {
  const soon = docs.filter((d) => d.daysLeft !== null && d.daysLeft <= 60).sort((a, b) => a.daysLeft - b.daysLeft);
  const vehicle = docs.find((d) => d.category === "Vehicle" && /insurance|puc|pollution/i.test(d.title) && !soon.includes(d));
  const list = [
    ...soon.slice(0, 1).map((d) => (d.daysLeft < 0 ? `My ${d.title} has expired. What should I do?` : `When does my ${d.title} expire?`)),
    ...(profile?.goals || []).slice(0, 2).map(goalQuestion),
    docs.length ? "What's expiring in the next 90 days?" : "How do I add a document?",
    vehicle && `Is my ${vehicle.title} still valid?`,
    profile?.lifeStage && STAGE_QUESTIONS[profile.lifeStage],
    "What do I need for a home loan?",
    "Who accessed my documents this month?",
    "How do I renew my passport?",
  ].filter(Boolean);
  return [...new Set(list)].slice(0, 5);
}

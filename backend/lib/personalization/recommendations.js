// Builds the "For you" list from a profile, the vault and account settings. Pure: no database access.
import { daysUntil } from "../dates.js";
import { documentType, GOALS, isType } from "./catalog.js";
import { CHECKLISTS, findDocument, matchChecklist } from "./checklists.js";

const PRIORITY = { high: 3, medium: 2, low: 1 };
const CHILD_WORDS = /child|son|daughter|baby|kid|junior|baal|\bbal\b/i;

const uploadLink = (typeId, title) => {
  const type = documentType(typeId);
  return `/documents/add?category=${encodeURIComponent(type.category)}&title=${encodeURIComponent(title || type.label)}`;
};
const remindLink = (title) => `/reminders?new=1&title=${encodeURIComponent(title)}`;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function childDocument(typeId, child, documents) {
  const name = child.name?.toLowerCase();
  return documents.find((d) => isType(typeId, d) && ((name && d.title.toLowerCase().includes(name)) || CHILD_WORDS.test(d.title)));
}

export function isDismissed(id, dismissed = [], now = new Date()) {
  return dismissed.some((d) => d.id === id && (!d.until || new Date(d.until) > now));
}

// Progress for each goal the user picked, in the order they appear in GOALS
export function goalProgress(profile, documents, now = new Date()) {
  return GOALS.filter((g) => profile.goals?.includes(g.id))
    .map((g) => CHECKLISTS.find((c) => c.slug === g.id))
    .filter(Boolean)
    .map((list) => matchChecklist(list, documents, { now, said: profile.documentsHave }));
}

/**
 * How complete the vault is for this person: the documents they said they have, the basics for
 * their life stage, and the required documents of their goal checklists. Null when nothing is expected yet.
 */
export function vaultCompleteness(profile, documents, now = new Date()) {
  const expected = new Set([...(profile.documentsHave || []), ...(profile.lifeStage ? ["aadhaar"] : [])]);
  if (["working", "self_employed", "retired"].includes(profile.lifeStage)) expected.add("pan");
  const missing = [...expected].filter((t) => !findDocument([t], documents, now)).map((t) => documentType(t).label);
  let ready = expected.size - missing.length;
  let total = expected.size;
  for (const list of goalProgress(profile, documents, now)) {
    ready += list.progress.ready;
    total += list.progress.total;
  }
  return total ? { percent: Math.round((ready / total) * 100), ready, total, missing } : null;
}

/**
 * @param {object} input
 * @param {object} input.profile          parsed profile (see DEFAULT_PROFILE)
 * @param {boolean} input.completed       whether onboarding was finished
 * @param {Array} input.documents         the user's documents: { id, title, category, expiryDate }
 * @param {object} input.account          { emailVerified, twoFactorEnabled, emergencyContacts }
 * @param {Array} input.dismissed         [{ id, until }] (until null = for good)
 */
export function buildRecommendations({ profile, completed = false, documents = [], account = {}, dismissed = [], now = new Date() }) {
  const items = [];
  const add = (item) => items.push(item);
  const said = profile.documentsHave || [];
  const has = (typeId) => Boolean(findDocument([typeId], documents, now));
  const thisYear = now.getFullYear();
  const age = profile.birthYear ? thisYear - profile.birthYear : null;
  const lead = profile.reminderLeadDays || 30;

  if (!completed) {
    add({ id: "setup:onboarding", kind: "setup", priority: "high", title: "Finish setting up DigiNest", reason: "Answer a few questions so we can suggest the documents and checklists that matter to you.", action: { label: "Continue", to: "/onboarding" } });
  }

  // Account security
  if (account.emailVerified === false) {
    add({ id: "security:verify-email", kind: "security", priority: "high", title: "Verify your email", reason: "Needed for family sharing, requests and emergency access. Open the link we emailed you.", action: { label: "Open settings", to: "/settings" } });
  }
  if (account.twoFactorEnabled === false) {
    add({ id: "security:2fa", kind: "security", priority: "medium", title: "Turn on two-step login", reason: "A code from an authenticator app keeps your vault safe even if your password leaks.", action: { label: "Set up", to: "/settings" } });
  }
  if (account.emergencyContacts === 0) {
    add({ id: "security:emergency-contact", kind: "security", priority: profile.lifeStage === "retired" ? "high" : "medium", title: "Add an emergency contact", reason: "Someone you trust can ask for access if something happens to you.", action: { label: "Add contact", to: "/emergency" } });
  }

  // Expired and soon-expiring documents
  for (const d of documents) {
    if (!d.expiryDate) continue;
    const days = daysUntil(d.expiryDate, now);
    const id = String(d.id ?? d._id);
    if (days < 0) {
      add({ id: `expired:${id}`, kind: "expiry", priority: "high", title: `${d.title} has expired`, reason: `It expired ${plural(-days, "day")} ago. Renew it before you need it.`, action: { label: "Open", to: `/documents/${id}` } });
    } else if (days <= Math.max(lead, 60)) {
      add({ id: `expiring:${id}`, kind: "expiry", priority: days <= lead ? "high" : "medium", title: `${d.title} expires in ${plural(days, "day")}`, reason: "Set a reminder to start the renewal in time.", action: { label: "Remind me", to: remindLink(`Renew ${d.title}`) } });
    }
  }

  // "You said you have it" but it isn't in the vault
  for (const typeId of said) {
    if (has(typeId)) continue;
    const type = documentType(typeId);
    add({ id: `said-have:${typeId}`, kind: "upload", priority: ["aadhaar", "pan", "passport", "driving_licence"].includes(typeId) ? "medium" : "low", title: `Add your ${type.label}`, reason: "You said you have this. Upload a copy so it's ready when you need it.", action: { label: "Upload", to: uploadLink(typeId) } });
  }

  // Documents most people at this stage need
  const core = [["aadhaar", "medium", "Used as ID and address proof almost everywhere."]];
  if (["working", "self_employed", "retired"].includes(profile.lifeStage)) core.push(["pan", "medium", "Needed for tax returns, bank accounts and most financial work."]);
  if (["working", "self_employed"].includes(profile.lifeStage)) core.push(["form16_itr", "low", "Lenders and visa offices ask for recent tax returns."]);
  if (profile.lifeStage === "student") core.push(["tenth", "low", "Asked for at every admission and job application."], ["twelfth", "low", "Asked for at college admission."]);
  if (profile.lifeStage === "retired") core.push(["pension_ppo", "low", "Keep your pension payment order safe for pension queries."], ["will", "low", "A will makes things simpler for your family."]);
  if (profile.household?.spouse) core.push(["marriage_certificate", "low", "Needed for joint loans, visas, insurance and changing your name."]);
  if (profile.household?.parents || profile.household?.children?.length) core.push(["health_insurance", "low", "Keep your family's health cover handy for hospital visits."]);
  if (has("vehicle_rc") || said.includes("vehicle_rc")) core.push(["vehicle_insurance", "medium", "Third-party insurance is mandatory for every vehicle."], ["puc", "low", "Keep a valid pollution certificate for your vehicle."]);
  for (const [typeId, priority, reason] of core) {
    if (has(typeId) || said.includes(typeId)) continue;
    const type = documentType(typeId);
    add({ id: `core:${typeId}`, kind: "missing", priority, title: `Add your ${type.label}`, reason, action: { label: "Upload", to: uploadLink(typeId) } });
  }

  // Children
  (profile.household?.children || []).forEach((child, i) => {
    const who = child.name || `your child born in ${child.birthYear}`;
    const childAge = thisYear - child.birthYear;
    const needs = [["birth_certificate", "medium"], ["aadhaar", "medium"]];
    if (childAge <= 16) needs.push(["vaccination_record", "low"]);
    for (const [typeId, priority] of needs) {
      if (childDocument(typeId, child, documents)) continue;
      const type = documentType(typeId);
      const title = `${type.label} for ${who}`;
      add({ id: `child:${i}:${typeId}`, kind: "missing", priority, title: `Add ${title}`, reason: child.name ? `We couldn't find a ${type.label.toLowerCase()} with "${child.name}" in its title.` : "Include your child's name in the title so we can match it.", action: { label: "Upload", to: uploadLink(typeId, child.name ? `${child.name} ${type.label}` : type.label) } });
    }
    // UIDAI makes a biometric update mandatory at ages 5 and 15
    if ((childAge >= 5 && childAge <= 6) || (childAge >= 15 && childAge <= 16)) {
      add({ id: `child:${i}:aadhaar-update:${childAge >= 15 ? 15 : 5}`, kind: "renewal", priority: "medium", title: `Update ${child.name || "your child"}'s Aadhaar biometrics`, reason: `Children must update fingerprints and photo in Aadhaar after turning ${childAge >= 15 ? 15 : 5}. Check the details at an Aadhaar centre.`, action: { label: "Remind me", to: remindLink(`Aadhaar biometric update for ${child.name || "child"}`) } });
    }
    if (childAge < 18 && profile.goals?.some((g) => ["passport", "education_abroad"].includes(g))) {
      add({ id: `child:${i}:minor-passport`, kind: "renewal", priority: "low", title: `Check ${child.name || "your child"}'s passport validity`, reason: "Passports for minors are usually valid for 5 years or until they turn 18, so they need renewing more often. Check with Passport Seva.", action: { label: "Open checklist", to: "/checklists?goal=passport" } });
    }
  });

  // Age-based renewals: phrased as checks because the rules have exceptions
  const licence = findDocument(["driving_licence"], documents, now);
  const hasLicence = licence || said.includes("driving_licence");
  if (hasLicence && !licence?.document.expiryDate && age !== null) {
    if (age >= 38 && age <= 41) {
      add({ id: "age:dl-40", kind: "renewal", priority: "medium", title: "Check your driving licence's expiry date", reason: "Licences issued before you turn 30 are commonly valid until 40, and renewal after 40 needs a medical certificate (Form 1A). Add the expiry date so we can remind you.", action: { label: "Remind me", to: remindLink("Check driving licence expiry") } });
    } else if (age >= 50) {
      add({ id: "age:dl-50", kind: "renewal", priority: "low", title: "Check your driving licence's expiry date", reason: "After 50, licences are usually renewed for 5 years at a time. Add the expiry date so we can remind you.", action: { label: "Remind me", to: remindLink("Check driving licence expiry") } });
    }
  }
  const month = now.getMonth(); // 0-based
  if (profile.lifeStage === "retired" && month >= 8 && month <= 10) {
    add({ id: `retired:life-certificate:${thisYear}`, kind: "renewal", priority: month >= 9 ? "high" : "medium", title: "Submit your annual life certificate", reason: "Pensioners usually submit a life certificate (Jeevan Pramaan) every November so the pension keeps coming. Check with your bank or pension office.", action: { label: "Remind me", to: remindLink("Submit life certificate (Jeevan Pramaan)") } });
  }

  // Goal checklists
  for (const list of goalProgress(profile, documents, now)) {
    const { ready, total, percent } = list.progress;
    add({
      id: `goal:${list.slug}`, kind: "goal", priority: percent === 100 ? "low" : "medium", progress: list.progress,
      title: percent === 100 ? `${list.title}: you have everything` : `${list.title}: ${ready} of ${total} ready`,
      reason: percent === 100 ? "All the documents on this checklist are in your vault." : `Still needed: ${list.missing.slice(0, 3).join(", ")}${list.missing.length > 3 ? "…" : ""}`,
      action: { label: "Open checklist", to: `/checklists?goal=${list.slug}` },
    });
  }

  const order = { setup: 0, security: 1, expiry: 2, renewal: 3, goal: 4, upload: 5, missing: 6 };
  return items
    .filter((item) => !isDismissed(item.id, dismissed, now))
    .sort((a, b) => PRIORITY[b.priority] - PRIORITY[a.priority] || order[a.kind] - order[b.kind]);
}

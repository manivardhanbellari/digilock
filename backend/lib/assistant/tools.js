// The assistant's tools. Both engines (Claude and the local one) call these, so
// the permission rules live in one place: a tool only ever reads vaults that
// accessibleVaults() returns for the logged-in user, and never returns a full
// document number. create_reminder does not save anything: it returns a
// proposal that the person confirms in the chat, which then calls POST /api/reminders.
import { daysUntil } from "../dates.js";
import { AccessLog, EmergencyContact, FamilyLink, Reminder, Share } from "../../models/index.js";
import { shareStatus } from "../shares.js";
import { checklistFor, SITUATIONS } from "./checklists.js";
import { FEATURES, PAGES } from "./features.js";
import { KNOWLEDGE, OFFICIAL_NOTE, topicById } from "./knowledge.js";
import { accessibleVaults, documentCard, loadDocument, loadDocuments, slimDocument } from "./vault.js";
import { findDocuments, toDateString } from "./text.js";

export const REMINDER_GROUPS = ["Renewal", "Correction", "Application Deadline", "Child Vaccination", "Personal Event"];
const CATEGORIES = ["Identity", "Education", "Health", "Finance", "Vehicle", "Property", "Family", "Others"];

const isString = (value, max = 200) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
const optionalString = (value, max = 200) => value === undefined || value === null || value === "" || isString(value, max);
const optionalInt = (value, min, max) => value === undefined || value === null || (Number.isInteger(value) && value >= min && value <= max);

class ToolInputError extends Error {}
const check = (ok, message) => {
  if (!ok) throw new ToolInputError(message);
};

const TOOLS = {
  search_documents: {
    activity: "Searching your documents…",
    description:
      "Search the documents the user can see: their own vault, plus family or emergency vaults shared with them. " +
      "Filter by free-text query (matches titles, typo tolerant), category, or documents expiring within N days (expired ones included). " +
      "Returns masked numbers only.",
    schema: {
      query: { type: "string", description: "Words from the document title, e.g. 'passport' or 'car insurance'" },
      category: { type: "string", enum: CATEGORIES },
      expiringWithinDays: { type: "integer", minimum: 0, maximum: 3650 },
      includeFamily: { type: "boolean", description: "Also search family or emergency vaults shared with the user. Default false." },
    },
    validate: (i) => {
      check(optionalString(i.query, 100), "query must be a short string");
      check(i.category === undefined || CATEGORIES.includes(i.category), "unknown category");
      check(optionalInt(i.expiringWithinDays, 0, 3650), "expiringWithinDays must be 0-3650");
      check(i.includeFamily === undefined || typeof i.includeFamily === "boolean", "includeFamily must be true or false");
    },
    async run(ctx, { query, category, expiringWithinDays, includeFamily }) {
      const vaults = includeFamily ? ctx.vaults : ctx.vaults.slice(0, 1);
      let docs = await loadDocuments(ctx.req, vaults);
      if (category) docs = docs.filter((doc) => doc.category === category);
      if (expiringWithinDays !== undefined) {
        docs = docs.filter((doc) => doc.daysLeft !== null && doc.daysLeft <= expiringWithinDays).sort((a, b) => a.daysLeft - b.daysLeft);
      }
      if (query) docs = findDocuments(query, docs);
      const shown = docs.slice(0, 10);
      return {
        result: { count: docs.length, documents: shown.map(slimDocument) },
        cards: shown.slice(0, 5).map(documentCard),
        sources: shown.slice(0, 5),
      };
    },
  },

  get_document: {
    activity: "Opening the document…",
    description:
      "Details of one document by id: dates, status, masked number and saved custom fields (long digit runs masked). " +
      "The full number is never returned; if the user wants to see it, tell them to tap 'Show number' on the card.",
    schema: { id: { type: "string", description: "Document id from search_documents" } },
    required: ["id"],
    validate: (i) => check(isString(i.id, 40), "id is required"),
    async run(ctx, { id }) {
      const doc = await loadDocument(ctx.req, ctx.vaults, id);
      if (!doc) return { result: { error: "Document not found" } };
      return { result: { ...slimDocument(doc), issueDate: doc.issueDate, hasFile: doc.hasFile, fields: doc.fields }, cards: [documentCard(doc)], sources: [doc] };
    },
  },

  list_expiring: {
    activity: "Checking expiry dates…",
    description: "The user's own documents that expire within N days, soonest first, including ones that have already expired.",
    schema: { days: { type: "integer", minimum: 1, maximum: 3650, description: "Look-ahead window in days, e.g. 30 or 90" } },
    required: ["days"],
    validate: (i) => check(optionalInt(i.days, 1, 3650) && i.days !== undefined, "days must be 1-3650"),
    async run(ctx, { days }) {
      const docs = (await loadDocuments(ctx.req, ctx.vaults.slice(0, 1)))
        .filter((doc) => doc.daysLeft !== null && doc.daysLeft <= days)
        .sort((a, b) => a.daysLeft - b.daysLeft);
      return {
        result: { days, count: docs.length, documents: docs.slice(0, 20).map(slimDocument) },
        cards: docs.slice(0, 6).map(documentCard),
        sources: docs.slice(0, 6),
      };
    },
  },

  list_reminders: {
    activity: "Looking at your reminders…",
    description: "Upcoming and overdue reminders: the user's own reminders plus automatic ones for documents expiring within 90 days.",
    schema: {},
    validate: () => {},
    async run(ctx) {
      const docs = (await loadDocuments(ctx.req, ctx.vaults.slice(0, 1))).filter((doc) => doc.daysLeft !== null && doc.daysLeft <= 90);
      const own = await Reminder.find({ userId: ctx.req.userId, done: false }).sort({ date: 1 }).limit(50);
      const items = [
        ...docs.map((doc) => ({ title: `${doc.title} ${doc.daysLeft < 0 ? "expired" : "expires"}`, date: doc.expiryDate, group: "Expiry", automatic: true })),
        ...own.map((r) => ({ title: r.title, date: r.date, group: r.group, automatic: false })),
      ]
        .map((item) => ({ ...item, daysLeft: daysUntil(item.date) }))
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 20);
      return {
        result: { count: items.length, reminders: items },
        cards: items.length
          ? [{ type: "list", title: "Reminders", items: items.slice(0, 8).map((r) => ({ title: r.title, detail: `${r.date} · ${relative(r.daysLeft)}`, to: "/reminders" })) }]
          : [],
      };
    },
  },

  create_reminder: {
    activity: "Preparing a reminder…",
    description:
      "Propose a reminder. This does NOT save it: the user sees a card with Confirm and Cancel buttons. " +
      "Say that they need to confirm it. Date is YYYY-MM-DD and must not be in the past.",
    schema: {
      title: { type: "string", maxLength: 150 },
      group: { type: "string", enum: REMINDER_GROUPS },
      date: { type: "string", description: "YYYY-MM-DD" },
    },
    required: ["title", "group", "date"],
    validate: (i) => {
      check(isString(i.title, 150), "title is required (max 150 characters)");
      check(REMINDER_GROUPS.includes(i.group), `group must be one of ${REMINDER_GROUPS.join(", ")}`);
      check(typeof i.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(i.date) && !Number.isNaN(Date.parse(i.date)), "date must be YYYY-MM-DD");
      check(i.date >= toDateString(new Date()), "date is in the past");
    },
    async run(ctx, { title, group, date }) {
      const proposal = { type: "reminder", title: title.trim(), group, date };
      return { result: { proposed: true, needsConfirmation: true, ...proposal }, cards: [proposal] };
    },
  },

  checklist_for: {
    activity: "Checking what you have…",
    description:
      "Documents needed for an Indian life event, each marked have / expired / missing against the user's vault. " +
      "Typical lists; offices and states vary.",
    schema: { situation: { type: "string", enum: SITUATIONS } },
    required: ["situation"],
    validate: (i) => check(SITUATIONS.includes(i.situation), `situation must be one of ${SITUATIONS.join(", ")}`),
    async run(ctx, { situation }) {
      const docs = await loadDocuments(ctx.req, ctx.vaults.slice(0, 1));
      const list = checklistFor(situation, docs);
      if (!list) return { result: { error: "That checklist isn't available" } };
      return {
        result: {
          title: list.title,
          ready: list.progress.ready,
          total: list.progress.total,
          items: list.items.map(({ label, kind, state, optional, document, note }) => ({ label, kind, state, optional, document: document?.title || null, note })),
          missing: list.missing,
          note: list.verifyNote,
        },
        cards: [{ type: "checklist", ...list }],
        sources: list.items.map((item) => item.document).filter(Boolean),
      };
    },
  },

  list_shares: {
    activity: "Checking your share links…",
    description: "The user's share links: who each is for, the document, fields shared, and whether it is still active.",
    schema: { activeOnly: { type: "boolean" } },
    validate: (i) => check(i.activeOnly === undefined || typeof i.activeOnly === "boolean", "activeOnly must be true or false"),
    async run(ctx, { activeOnly }) {
      const shares = (await Share.find({ ownerId: ctx.req.userId }).sort({ createdAt: -1 }).limit(100))
        .map((s) => ({ recipient: s.recipient, document: s.documentTitle, fields: s.fields, includesFile: s.includeFile, status: shareStatus(s), expiresAt: s.expiresAt }))
        .filter((s) => !activeOnly || s.status === "Active");
      return {
        result: { count: shares.length, shares: shares.slice(0, 20) },
        cards: shares.length
          ? [{ type: "list", title: activeOnly ? "Active share links" : "Share links", items: shares.slice(0, 8).map((s) => ({ title: `${s.document} → ${s.recipient}`, detail: `${s.status} · ${s.fields.join(", ") || "file only"}`, to: "/history" })) }]
          : [],
      };
    },
  },

  access_history: {
    activity: "Reading your access history…",
    description: "Who opened the user's documents or share links in the last N days, newest first, with a count per person.",
    schema: { days: { type: "integer", minimum: 1, maximum: 365 } },
    validate: (i) => check(optionalInt(i.days, 1, 365), "days must be 1-365"),
    async run(ctx, { days = 30 }) {
      const since = new Date(Date.now() - days * 86_400_000);
      const entries = await AccessLog.find({ ownerId: ctx.req.userId, createdAt: { $gte: since } }).sort({ createdAt: -1 }).limit(200);
      const who = (e) => e.viewer || e.recipient || "Someone with a link";
      const counts = {};
      for (const e of entries) counts[who(e)] = (counts[who(e)] || 0) + 1;
      return {
        result: {
          days, total: entries.length, byPerson: counts,
          recent: entries.slice(0, 10).map((e) => ({ who: who(e), document: e.documentTitle, action: e.action, at: e.createdAt })),
        },
        cards: entries.length
          ? [{ type: "list", title: `Access in the last ${days} days`, items: entries.slice(0, 8).map((e) => ({ title: `${who(e)} · ${e.action || "Opened"}`, detail: `${e.documentTitle || ""} · ${toDateString(e.createdAt)}`, to: "/history" })) }]
          : [],
      };
    },
  },

  family_and_emergency: {
    activity: "Checking family and emergency access…",
    description:
      "Who can see the user's vault: family members with their role (view, add or manage), and emergency contacts with their waiting period and status. " +
      "Also the vaults other people shared with the user.",
    schema: {},
    validate: () => {},
    async run(ctx) {
      const [members, contacts] = await Promise.all([
        FamilyLink.find({ ownerId: ctx.req.userId }),
        EmergencyContact.find({ ownerId: ctx.req.userId }),
      ]);
      const family = members.map((m) => ({ name: m.name, relation: m.relation, role: m.role, status: m.status }));
      const emergency = contacts.map((c) => ({
        name: c.name, waitDays: c.waitDays,
        status: !c.opensAt ? "Ready" : c.opensAt > new Date() ? `Requested access, opens ${toDateString(c.opensAt)}` : "Has access now",
      }));
      const sharedWithMe = ctx.vaults.slice(1).map((v) => ({ owner: v.name, role: v.role }));
      const items = [
        ...family.map((m) => ({ title: `${m.name} (${m.relation})`, detail: `${ROLE_TEXT[m.role]}${m.status === "Invited" ? " · invitation pending" : ""}`, to: "/family" })),
        ...emergency.map((c) => ({ title: `${c.name} · emergency contact`, detail: `${c.status} · ${c.waitDays}-day wait`, to: "/emergency" })),
      ];
      return {
        result: { family, emergency, sharedWithMe, roles: ROLE_TEXT },
        cards: items.length ? [{ type: "list", title: "Who can see your vault", items }] : [],
      };
    },
  },

  navigate: {
    activity: "Finding the page…",
    description: "Show the user a button that opens a page of the app.",
    schema: { page: { type: "string", enum: Object.keys(PAGES) } },
    required: ["page"],
    validate: (i) => check(Object.hasOwn(PAGES, i.page), "unknown page"),
    async run(ctx, { page }) {
      const target = PAGES[page];
      return { result: { shown: true, ...target }, actions: [{ type: "navigate", ...target }] };
    },
  },

  explain_feature: {
    activity: "Looking up how that works…",
    description: "Step-by-step help for a feature of this app (sharing, uploading, family, emergency access, reminders, privacy and so on).",
    schema: { topic: { type: "string", enum: Object.keys(FEATURES) } },
    required: ["topic"],
    validate: (i) => check(Object.hasOwn(FEATURES, i.topic), "unknown topic"),
    async run(ctx, { topic }) {
      const feature = FEATURES[topic];
      return {
        result: { title: feature.title, steps: feature.steps },
        cards: [{ type: "links", title: feature.title, items: feature.links.map(([page, label]) => ({ label, to: PAGES[page].to })) }],
      };
    },
  },
};

Object.assign(TOOLS, {
  knowledge_lookup: {
    activity: "Looking it up…",
    description:
      "Curated, India-specific guidance on how to get, renew or update a document or service (steps, documents usually needed, official portal). " +
      "Use it for general questions such as 'how do I renew my passport?' or 'what is ABHA?', and base your answer on it.",
    schema: { topic: { type: "string", enum: KNOWLEDGE.map((k) => k.id) } },
    required: ["topic"],
    validate: (i) => check(Boolean(topicById(i.topic)), "unknown topic"),
    async run(ctx, { topic }) {
      const item = topicById(topic);
      const { keywords, ...rest } = item; // eslint-disable-line no-unused-vars
      return {
        result: { ...rest, note: OFFICIAL_NOTE },
        cards: item.checklist ? [{ type: "links", title: item.title, items: [{ label: "See the checklist", to: `/checklists?goal=${item.checklist}` }] }] : [],
      };
    },
  },

  suggest_replies: {
    activity: "Thinking of next steps…",
    description: "Show up to 4 short tap-to-send replies under your answer (answers to your clarifying question, or useful follow-ups). Call it once, near the end of every answer.",
    schema: { options: { type: "array", items: { type: "string", maxLength: 80 }, maxItems: 4 } },
    required: ["options"],
    validate: (i) => check(Array.isArray(i.options) && i.options.length <= 4 && i.options.every((o) => isString(o, 80)), "options must be up to 4 short strings"),
    async run(ctx, { options }) {
      return { result: { shown: true }, suggestions: options.map((o) => o.trim()) };
    },
  },
});

const ROLE_TEXT = { view: "Can view your documents", add: "Can view and add documents", manage: "Can view, add, edit and share documents" };
const relative = (days) => (days < 0 ? `${-days} days ago` : days === 0 ? "today" : `in ${days} days`);

// Tool definitions for the Messages API, in a fixed order so the prompt cache holds
export const toolDefinitions = Object.entries(TOOLS).map(([name, tool]) => ({
  name,
  description: tool.description,
  eager_input_streaming: true,
  input_schema: { type: "object", properties: tool.schema, required: tool.required || [], additionalProperties: false },
}));

export const toolActivity = (name) => TOOLS[name]?.activity || "Working…";

// Runs tools for one request. Everything a tool shows in the UI is collected here.
export async function createToolbox(req, { onActivity = () => {} } = {}) {
  const ctx = { req, vaults: await accessibleVaults(req.user) };
  const collected = { cards: [], actions: [], sources: new Map(), suggestions: [] };
  return {
    collected,
    vaults: ctx.vaults,
    // Documents for the local engine to pick from; nothing is shown to the user
    documents: (includeFamily = false) => loadDocuments(req, includeFamily ? ctx.vaults : ctx.vaults.slice(0, 1)),
    async run(name, input = {}) {
      const tool = Object.hasOwn(TOOLS, name) ? TOOLS[name] : null;
      if (!tool) return { error: `Unknown tool ${name}` };
      onActivity(name, tool.activity);
      try {
        if (typeof input !== "object" || input === null || Array.isArray(input)) throw new ToolInputError("input must be an object");
        tool.validate(input);
        const output = await tool.run(ctx, input);
        collected.cards.push(...(output.cards || []));
        collected.actions.push(...(output.actions || []));
        collected.suggestions.push(...(output.suggestions || []));
        for (const doc of output.sources || []) collected.sources.set(doc.id, { id: doc.id, title: doc.title });
        return output.result;
      } catch (error) {
        if (error instanceof ToolInputError) return { error: error.message };
        throw error;
      }
    },
  };
}

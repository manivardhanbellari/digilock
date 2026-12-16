// Validates profile updates. Every field is optional on PUT; unknown fields are refused.
import { fail, integer, oneOf, text } from "../http.js";
import { GOALS, HAVE_GRID, INDIAN_STATES, LEAD_TIMES, LIFE_STAGES } from "./catalog.js";

export const DEFAULT_PROFILE = Object.freeze({
  forWhom: "me",
  lifeStage: "",
  state: "",
  birthYear: null,
  household: { spouse: false, children: [], parents: false, dependents: 0 },
  goals: [],
  documentsHave: [],
  reminderLeadDays: 30,
});

const FIELDS = ["forWhom", "lifeStage", "state", "birthYear", "household", "goals", "documentsHave", "reminderLeadDays", "completed"];

const year = (value, label, now) => integer(value, label, now.getFullYear() - 120, now.getFullYear());
const bool = (value, label) => (typeof value === "boolean" ? value : fail(400, `${label} must be true or false`));

function idList(value, options, label) {
  if (!Array.isArray(value)) fail(400, `${label} must be a list`);
  for (const id of value) if (typeof id !== "string" || !options.includes(id)) fail(400, `Please choose a valid ${label.toLowerCase()}`);
  return [...new Set(value)];
}

function parseHousehold(value, now) {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(400, "Household is not valid");
  for (const key of Object.keys(value)) if (!["spouse", "children", "parents", "dependents"].includes(key)) fail(400, `Unknown household field: ${key}`);
  const children = value.children ?? [];
  if (!Array.isArray(children)) fail(400, "Children must be a list");
  if (children.length > 10) fail(400, "You can add up to 10 children");
  return {
    spouse: value.spouse === undefined ? false : bool(value.spouse, "Spouse"),
    parents: value.parents === undefined ? false : bool(value.parents, "Parents"),
    dependents: value.dependents === undefined ? 0 : integer(value.dependents, "Other dependents", 0, 20),
    children: children.map((child, i) => {
      if (!child || typeof child !== "object") fail(400, `Child ${i + 1} is not valid`);
      return { name: text(child.name, "Child's name", { max: 60, optional: true }), birthYear: year(child.birthYear, "Child's birth year", now) };
    }),
  };
}

// Returns { profile, completed } with the update applied over `current`
export function parseProfileUpdate(body, current = DEFAULT_PROFILE, now = new Date()) {
  if (!body || typeof body !== "object" || Array.isArray(body)) fail(400, "Invalid request");
  for (const key of Object.keys(body)) if (!FIELDS.includes(key)) fail(400, `Unknown field: ${key}`);
  const next = structuredClone({ ...DEFAULT_PROFILE, ...current });
  const has = (key) => body[key] !== undefined;

  if (has("forWhom")) next.forWhom = oneOf(body.forWhom, ["me", "family"], "option for who this is for");
  if (has("lifeStage")) next.lifeStage = body.lifeStage === "" ? "" : oneOf(body.lifeStage, LIFE_STAGES.map((s) => s.id), "life stage");
  if (has("state")) next.state = body.state === "" ? "" : oneOf(body.state, INDIAN_STATES, "state");
  if (has("birthYear")) next.birthYear = body.birthYear === null || body.birthYear === "" ? null : year(body.birthYear, "Birth year", now);
  if (has("household")) next.household = parseHousehold(body.household, now);
  if (has("goals")) next.goals = idList(body.goals, GOALS.map((g) => g.id), "Goals");
  if (has("documentsHave")) next.documentsHave = idList(body.documentsHave, HAVE_GRID, "Documents");
  if (has("reminderLeadDays")) next.reminderLeadDays = oneOf(body.reminderLeadDays, LEAD_TIMES, "reminder lead time");
  const completed = has("completed") ? bool(body.completed, "Completed") : undefined;
  return { profile: next, completed };
}

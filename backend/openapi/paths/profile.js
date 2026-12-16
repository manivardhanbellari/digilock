import { arr, bool, dateTime, int, json, noContent, obj, str } from "../helpers.js";

export const tag = { name: "Profile", description: "Onboarding answers, personal recommendations and life-event checklists" };

const profile = { type: "object", description: "Life stage, state, goals, documents you said you have, and reminder lead times (encrypted at rest)" };
const checklist = { type: "object", description: "A checklist with each item matched against your vault" };

export default {
  "GET /api/profile": { summary: "Your profile", responses: { 200: json(obj({ profile, completed: bool("Onboarding finished") })) } },
  "PUT /api/profile": {
    summary: "Update your profile",
    description: "Send only the fields that change; `completed: true` finishes onboarding.",
    body: { type: "object", properties: { completed: bool() }, additionalProperties: true },
    responses: { 200: json(obj({ profile, completed: bool() })) },
  },
  "GET /api/profile/options": {
    summary: "Choices for the profile form",
    responses: { 200: json(obj({ lifeStages: arr({ type: "object" }), goals: arr({ type: "object" }), states: arr({}), leadTimes: arr({}), documents: arr(obj({ id: str(), label: str(), category: str(), icon: str() })) })) },
  },
  "GET /api/profile/recommendations": {
    summary: "Suggestions for you",
    responses: { 200: json(obj({ recommendations: arr({ type: "object" }), goals: arr(obj({ slug: str(), title: str(), progress: { type: "object" } })), completed: bool(), lifeStage: str(), state: str() })) },
  },
  "POST /api/profile/recommendations/{id}/dismiss": {
    summary: "Hide a suggestion",
    description: "For `days` days, or for good when `days` is left out.",
    body: obj({ days: int(null, { minimum: 1, maximum: 365 }) }),
    responses: { 200: json(obj({ id: str(), until: { anyOf: [dateTime(), { type: "null" }] } })) },
  },
  "DELETE /api/profile/recommendations/dismissed": { summary: "Show hidden suggestions again", responses: { 204: noContent } },
  "GET /api/checklists": {
    summary: "Life-event checklists",
    description: "Each item is ticked off from your vault. Ones matching your goals come first.",
    responses: { 200: json(obj({ checklists: arr(checklist), goals: arr(str()), verifyNote: str() })) },
  },
  "GET /api/checklists/{slug}": { summary: "One checklist", responses: { 200: json(obj({ checklist })) } },
};

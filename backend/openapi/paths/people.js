import { arr, bool, dateTime, id, int, json, noContent, obj, ref, str } from "../helpers.js";

export const tag = { name: "People", description: "Consent requests, family access and emergency access. People are matched by verified email." };

const email = str(null, { format: "email" });
const role = str("view: see documents. add: also add. manage: also edit, delete and share.", { enum: ["view", "add", "manage"] });
const shareLink = { anyOf: [obj({ status: str(), link: { anyOf: [str(), { type: "null" }] }, expiresAt: dateTime() }), { type: "null" }] };

export default {
  "GET /api/requests": {
    summary: "Requests you received and sent",
    responses: {
      200: json(obj({
        received: arr({ allOf: [ref("ConsentRequest"), obj({ requester: { anyOf: [ref("Person"), { type: "null" }] } })] }),
        sent: arr({ allOf: [ref("ConsentRequest"), obj({ email, share: shareLink })] }),
      })),
    },
  },
  "POST /api/requests": {
    verified: true,
    limited: true,
    summary: "Ask someone for a document",
    body: obj({
      email, organization: str(null, { maxLength: 120 }), document: str(null, { maxLength: 120 }), fields: str(null, { maxLength: 300 }),
      purpose: str(null, { maxLength: 300 }), minutes: int(null, { minimum: 10, maximum: 129600 }),
    }, ["email", "organization", "document", "fields", "purpose", "minutes"]),
    responses: { 201: json(obj({ request: ref("ConsentRequest") }), "Sent") },
  },
  "DELETE /api/requests/{id}": { summary: "Cancel a pending request you sent", responses: { 204: noContent } },
  "POST /api/requests/{id}/approve": {
    verified: true,
    confirm: true,
    summary: "Approve a request by sharing a document",
    body: { allOf: [ref("ShareInput"), obj({ minutes: int("Defaults to the requested time") })] },
    responses: { 200: json(obj({ share: ref("Share") })), 409: { description: "Already answered", content: { "application/json": { schema: ref("Error") } } } },
  },
  "POST /api/requests/{id}/reject": { verified: true, summary: "Reject a request", responses: { 204: noContent } },

  "GET /api/family": {
    summary: "Your family group",
    description: "`members` are people you invited; `joined` are vaults you can open; `invitations` wait for you to accept.",
    responses: { 200: json(obj({ members: arr(ref("FamilyMember")), joined: arr(ref("FamilyAccess")), invitations: arr(ref("FamilyAccess")) })) },
  },
  "POST /api/family": {
    verified: true,
    confirm: true,
    limited: true,
    summary: "Invite a family member",
    body: obj({ email, name: str(null, { maxLength: 100 }), relation: str(null, { maxLength: 50 }), role }, ["email", "name", "relation", "role"]),
    responses: { 201: json(obj({ member: ref("FamilyMember") }), "Invited") },
  },
  "PATCH /api/family/{id}": { confirm: true, summary: "Change a member's permission", body: obj({ role }, ["role"]), responses: { 200: json(obj({ member: ref("FamilyMember") })) } },
  "POST /api/family/{id}/accept": { verified: true, summary: "Accept an invitation", responses: { 204: noContent } },
  "DELETE /api/family/{id}": { summary: "Remove a member, leave a group or decline an invitation", responses: { 204: noContent } },

  "GET /api/emergency": {
    summary: "Emergency contacts, people who trust you, and your card",
    responses: {
      200: json(obj({
        contacts: arr(obj({ id: id(), name: str(), email, waitDays: int(), opensAt: { anyOf: [dateTime(), { type: "null" }] }, status: ref("EmergencyStatus") })),
        trustedBy: arr(obj({ id: id(), ownerId: id(), owner: { anyOf: [ref("Person"), { type: "null" }] }, waitDays: int(), opensAt: { anyOf: [dateTime(), { type: "null" }] }, status: ref("EmergencyStatus") })),
        card: { anyOf: [ref("EmergencyCard"), { type: "null" }] },
        cardLink: { anyOf: [str("Public card link"), { type: "null" }] },
      })),
    },
  },
  "POST /api/emergency/contacts": {
    verified: true,
    confirm: true,
    limited: true,
    summary: "Add an emergency contact",
    description: "They can ask for view access, which opens after `waitDays` unless you refuse.",
    body: obj({ email, name: str(null, { maxLength: 100 }), waitDays: int(null, { minimum: 1, maximum: 30 }) }, ["email", "name", "waitDays"]),
    responses: { 201: json(obj({ id: id() }), "Added") },
  },
  "DELETE /api/emergency/contacts/{id}": { summary: "Remove an emergency contact", responses: { 204: noContent } },
  "POST /api/emergency/contacts/{id}/request": {
    verified: true,
    limited: true,
    summary: "Ask for emergency access (as the contact)",
    responses: { 200: json(obj({ opensAt: dateTime() })) },
  },
  "POST /api/emergency/contacts/{id}/refuse": { summary: "Refuse or close emergency access (as the owner)", responses: { 204: noContent } },
  "PUT /api/emergency/card": {
    summary: "Save your emergency card",
    body: { allOf: [ref("EmergencyCard"), obj({ public: bool("Make a public link, e.g. for a lock-screen QR code") })] },
    responses: { 200: json(obj({ card: ref("EmergencyCard"), cardLink: { anyOf: [str(), { type: "null" }] } })) },
  },
};

import { arr, binary, bool, dateTime, json, obj, ref, str } from "../helpers.js";

export const tag = { name: "Public", description: "Pages opened from share links and emergency cards, without an account. Tokens go in the body so they stay out of logs." };

const token = str("The part of the link after #");
const viewer = str("The viewer's name, recorded in the owner's history", { maxLength: 100 });

export default {
  "POST /api/public/share": {
    auth: false,
    limited: true,
    summary: "Preview a share link",
    description: "Shows who it is for without revealing or logging anything.",
    body: obj({ token }, ["token"]),
    responses: { 200: json(obj({ recipient: str(), purpose: str(), expiresAt: dateTime(), includeFile: bool() })), 404: { $ref: "#/components/responses/NotFound" } },
  },
  "POST /api/public/share/open": {
    auth: false,
    limited: true,
    summary: "Open a shared document's details",
    description: "Recorded in the owner's access history, and emails them if they chose alerts.",
    body: obj({ token, viewer }, ["token", "viewer"]),
    responses: { 200: json(obj({ title: str(), fields: arr(obj({ name: str(), value: str() })), file: { anyOf: [obj({ type: str() }), { type: "null" }] } })), 404: { $ref: "#/components/responses/NotFound" } },
  },
  "POST /api/public/share/file": {
    auth: false,
    limited: true,
    summary: "Download a shared file",
    description: "Watermarked with the recipient, viewer and date.",
    body: obj({ token, viewer }, ["token", "viewer"]),
    responses: { 200: binary("The watermarked file"), 404: { $ref: "#/components/responses/NotFound" } },
  },
  "POST /api/public/emergency-card": {
    auth: false,
    limited: true,
    summary: "Open a public emergency card",
    body: obj({ token }, ["token"]),
    responses: { 200: json(obj({ name: str(), card: ref("EmergencyCard") })), 404: { $ref: "#/components/responses/NotFound" } },
  },
};

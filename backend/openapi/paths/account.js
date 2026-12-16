import { arr, binary, bool, json, noContent, obj, ref, str } from "../helpers.js";

export const tag = { name: "Account", description: "Settings, devices, two-step login, export and deletion" };

const password = str("Your current password", { format: "password" });

export default {
  "PATCH /api/account/preferences": {
    summary: "Change settings",
    description: "Only the booleans sent are changed.",
    body: obj({ accessAlerts: bool("Email when a shared document is opened"), reminderEmails: bool(), aiEnabled: bool("Allow AI features") }),
    responses: { 200: json(ref("UserResponse")) },
  },
  "POST /api/account/password": {
    limited: true,
    confirm: true,
    summary: "Change password",
    description: "Logs out every other device.",
    body: obj({ password, newPassword: str("At least 8 characters", { minLength: 8, format: "password" }) }, ["password", "newPassword"]),
    responses: { 204: noContent },
  },
  "GET /api/account/sessions": { summary: "Logged-in devices", responses: { 200: json(obj({ sessions: arr(ref("Session")) })) } },
  "DELETE /api/account/sessions": { summary: "Log out every other device", responses: { 204: noContent } },
  "DELETE /api/account/sessions/{id}": { summary: "Log out one device", responses: { 204: noContent } },
  "POST /api/account/two-factor/setup": {
    limited: true,
    summary: "Start turning on two-step login",
    body: obj({ password }, ["password"]),
    responses: { 200: json(obj({ secret: str("Base32 secret for manual entry"), qrCode: str("PNG data: URL to scan") })) },
  },
  "POST /api/account/two-factor/enable": {
    limited: true,
    summary: "Finish turning on two-step login",
    description: "Returns 8 single-use recovery codes. They are shown only once.",
    body: obj({ code: str("A code from the authenticator app") }, ["code"]),
    responses: { 200: json(obj({ recoveryCodes: arr(str()), user: ref("User") })) },
  },
  "POST /api/account/two-factor/disable": {
    limited: true,
    confirm: true,
    summary: "Turn off two-step login",
    body: obj({ password }, ["password"]),
    responses: { 200: json(ref("UserResponse")) },
  },
  "GET /api/account/export": {
    confirm: true,
    summary: "Download all your data",
    description: "A ZIP with data.json (decrypted) and every file.",
    responses: { 200: binary("ZIP archive", ["application/zip"]) },
  },
  "DELETE /api/account": {
    limited: true,
    confirm: true,
    summary: "Delete the account and everything in it",
    body: obj({ password, confirm: str('Must be "DELETE"', { const: "DELETE" }) }, ["password", "confirm"]),
    responses: { 204: noContent },
  },
};

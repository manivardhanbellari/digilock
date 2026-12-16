import { bool, json, noContent, obj, ref, str } from "../helpers.js";

export const tag = { name: "Auth", description: "Registration, login, email verification and password reset" };

const password = str("At least 8 characters, at most 72 bytes", { minLength: 8, format: "password" });
const token = obj({ token: str("The part of the emailed link after #") }, ["token"]);

export default {
  "POST /api/auth/register": {
    auth: false,
    limited: true,
    summary: "Create an account",
    description: "Logs the new account in (sets the session cookie) and emails a verification link.",
    body: obj({ name: str(null, { maxLength: 100, example: "Asha Rao" }), email: str(null, { format: "email" }), password }, ["name", "email", "password"]),
    responses: { 201: json(ref("UserResponse"), "Created and logged in") },
  },
  "POST /api/auth/login": {
    auth: false,
    limited: true,
    summary: "Log in",
    description: "With two-step login on, the first call without `code` returns `{ twoFactorRequired: true }`; call again with the code. A login from a new device sends an email.",
    body: obj({ email: str(null, { format: "email", example: "demo@diginest.local" }), password: str(null, { format: "password", example: "Demo-pass-123" }), code: str("Authenticator or recovery code") }, ["email", "password"]),
    responses: {
      200: json({ oneOf: [ref("UserResponse"), obj({ twoFactorRequired: bool() })] }, "Logged in, or a code is needed"),
      401: { $ref: "#/components/responses/Unauthorized" },
    },
  },
  "POST /api/auth/logout": { summary: "Log out this device", responses: { 204: noContent } },
  "GET /api/auth/me": { summary: "The logged-in account", responses: { 200: json(ref("UserResponse")) } },
  "POST /api/auth/confirm": {
    limited: true,
    summary: "Confirm a two-step code",
    description: "Unlocks sensitive actions (sharing, deleting, exporting) for 10 minutes.",
    body: obj({ code: str() }, ["code"]),
    responses: { 204: noContent },
  },
  "POST /api/auth/verify-email": { auth: false, limited: true, summary: "Verify an email address", body: token, responses: { 204: noContent } },
  "POST /api/auth/resend-verification": { limited: true, summary: "Send the verification email again", responses: { 204: noContent, 503: json(ref("Error"), "The email could not be sent") } },
  "POST /api/auth/forgot-password": {
    auth: false,
    limited: true,
    summary: "Email a password reset link",
    description: "Always responds the same way, so it never reveals whether an account exists.",
    body: obj({ email: str(null, { format: "email" }) }, ["email"]),
    responses: { 204: noContent },
  },
  "POST /api/auth/reset-password": {
    auth: false,
    limited: true,
    summary: "Choose a new password",
    description: "Logs out every device and marks the email as verified.",
    body: obj({ token: str(), password }, ["token", "password"]),
    responses: { 204: noContent },
  },
};

// OpenAPI 3.1 description of the API, served at /api/openapi.json and shown at /api/docs.
// To document new endpoints, add or edit a file in ./paths/. Each file exports
// `tag` ({ name, description }) and a default object of "METHOD /api/path" operations
// (see helpers.js). backend/test/platform.test.js fails if a route is missing here.
import { readdirSync } from "node:fs";
import { env } from "../config/env.js";
import { buildPaths } from "./helpers.js";
import { schemas } from "./schemas.js";

const files = readdirSync(new URL("./paths/", import.meta.url)).filter((name) => name.endsWith(".js")).sort();
const areas = await Promise.all(files.map((name) => import(`./paths/${name}`)));

// Areas in reading order; others follow alphabetically
const ORDER = ["Auth", "Account", "Documents", "Assistant", "Shares", "Public", "People", "Reminders", "Life events", "Profile"];
const rank = (area) => (ORDER.includes(area.tag.name) ? ORDER.indexOf(area.tag.name) : ORDER.length);
areas.sort((a, b) => rank(a) - rank(b));

const tags = [];
const definitions = {};
for (const area of areas) {
  tags.push(area.tag);
  for (const [key, spec] of Object.entries(area.default)) definitions[key] = { tag: area.tag.name, ...spec };
}

const error = (description) => ({ description, content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } });

export const openapi = {
  openapi: "3.1.0",
  info: {
    title: "DigiNest API",
    version: env.VERSION,
    description: [
      "The API behind DigiNest, a private document vault. Everything lives under `/api`.",
      "",
      "**Logging in.** `POST /api/auth/login` (or register) sets an HttpOnly session cookie, `diginest_session`, which the browser sends with every request. On this page, log in with *Try it out* and the following requests use that session.",
      "",
      "**Required header.** Every request other than GET, HEAD and OPTIONS must send `X-Requested-With: DigiNest`. Other websites can't send this header, so it blocks cross-site request forgery. This page adds it for you.",
      "",
      "**Errors** are JSON: `{ \"error\": \"A message you can show\", \"code\": \"OPTIONAL_CODE\" }`. Codes include `CONFIRM_REQUIRED` (confirm a two-step code first) and `EMAIL_NOT_VERIFIED`.",
      "",
      "**Privacy.** Document numbers, custom fields, files and life events are encrypted at rest. Share and emergency-card tokens are sent in request bodies, never in URLs.",
    ].join("\n"),
  },
  servers: [{ url: "/", description: "This server" }],
  tags,
  paths: buildPaths(definitions),
  components: {
    securitySchemes: {
      sessionCookie: { type: "apiKey", in: "cookie", name: "diginest_session", description: "Set by login or registration." },
      appHeader: { type: "apiKey", in: "header", name: "X-Requested-With", description: "Must be `DigiNest` on requests that change something." },
    },
    schemas,
    responses: {
      BadRequest: error("The request is not valid. `error` says why."),
      Unauthorized: error("Not logged in, or the session ended."),
      Forbidden: error("Not allowed, a missing `X-Requested-With` header, or a step needed first (see `code`)."),
      NotFound: error("Not found, or not yours."),
      TooManyRequests: error("Too many attempts. Try again later."),
    },
  },
};

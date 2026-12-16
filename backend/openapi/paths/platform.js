import { json, ref } from "../helpers.js";

export const tag = { name: "Platform", description: "Server status and this documentation" };

export default {
  "GET /api/health": {
    auth: false,
    summary: "Server status",
    description: "Pings the database. Responds `503` with `status: degraded` when the database can't be reached.",
    responses: { 200: json(ref("Health")), 503: json(ref("Health"), "The database is down") },
  },
  "GET /api/openapi.json": {
    auth: false,
    summary: "This OpenAPI document",
    responses: { 200: json({ type: "object" }) },
  },
};

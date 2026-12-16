// Small builders that keep the per-area path files short.
// A path file exports { "METHOD /api/path/{param}": operation, ... } where an operation is:
//   summary, description, tag, auth (default true), body (JSON schema), form (multipart schema),
//   query ({ name: schema | { schema, required, description } }), responses ({ status: response }),
//   confirm (needs a recent two-step confirmation), verified (needs a verified email), limited (rate limited)

export const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
export const str = (description, extra = {}) => ({ type: "string", ...(description && { description }), ...extra });
export const bool = (description) => ({ type: "boolean", ...(description && { description }) });
export const int = (description, extra = {}) => ({ type: "integer", ...(description && { description }), ...extra });
export const arr = (items, extra = {}) => ({ type: "array", items, ...extra });
export const date = (description = "Calendar date") => str(description, { format: "date", example: "2026-04-01" });
export const dateTime = (description) => str(description, { format: "date-time" });
export const id = (description = "Record id") => str(description, { pattern: "^[0-9a-f]{24}$", example: "665f1c2b9a1e4b0012345678" });
export const obj = (properties, required) => ({ type: "object", properties, ...(required?.length && { required }) });

export const json = (schema, description = "OK") => ({ description, content: { "application/json": { schema } } });
export const noContent = { description: "Done. No content." };
export const binary = (description = "The file", types = ["application/pdf", "image/jpeg", "image/png", "image/webp"]) => ({
  description,
  content: Object.fromEntries(types.map((type) => [type, { schema: { type: "string", format: "binary" } }])),
});

const errorRef = (name) => ({ $ref: `#/components/responses/${name}` });

function operation(method, path, spec) {
  const { summary, description, tag, auth = true, body, form, query = {}, responses = {}, confirm, verified, limited } = spec;
  const notes = [
    description,
    confirm && "With two-step login on, needs a code confirmed in the last 10 minutes (`POST /api/auth/confirm`), otherwise `403` with `code: CONFIRM_REQUIRED`.",
    verified && "Needs a verified email address, otherwise `403` with `code: EMAIL_NOT_VERIFIED`.",
    limited && "Rate limited per IP address (or per user for AI); `429` when exceeded.",
  ].filter(Boolean);

  const parameters = [
    ...[...path.matchAll(/\{(\w+)\}/g)].map(([, name]) => ({ name, in: "path", required: true, schema: { type: "string" } })),
    ...Object.entries(query).map(([name, value]) => {
      const { schema = value, required = false, description: about } = value.schema ? value : {};
      return { name, in: "query", required, schema, ...(about && { description: about }) };
    }),
  ];

  const changes = !["get", "head"].includes(method);
  const op = {
    tags: [tag],
    summary,
    ...(notes.length && { description: notes.join("\n\n") }),
    operationId: `${method}${path.replace(/^\/api/, "").replace(/\{(\w+)\}/g, "By_$1").replace(/[^a-zA-Z0-9]+(.)?/g, (_, c = "") => c.toUpperCase())}`,
    ...(parameters.length && { parameters }),
    security: [{ ...(auth && { sessionCookie: [] }), ...(changes && { appHeader: [] }) }],
    responses: { ...responses },
  };
  if (body) op.requestBody = { required: true, content: { "application/json": { schema: body } } };
  if (form) op.requestBody = { required: true, content: { "multipart/form-data": { schema: form } } };

  const add = (status, name) => (op.responses[status] ??= errorRef(name));
  if (body || form || parameters.some((p) => p.in === "query")) add(400, "BadRequest");
  if (auth) add(401, "Unauthorized");
  if (changes || confirm || verified) add(403, "Forbidden");
  if (path.includes("{")) add(404, "NotFound");
  if (limited) add(429, "TooManyRequests");
  return op;
}

// Turns { "POST /api/x": spec } into an OpenAPI paths object
export function buildPaths(definitions) {
  const paths = {};
  for (const [key, spec] of Object.entries(definitions)) {
    const [method, path] = key.split(" ");
    const lower = method.toLowerCase();
    (paths[path] ??= {})[lower] = operation(lower, path, spec);
  }
  return paths;
}

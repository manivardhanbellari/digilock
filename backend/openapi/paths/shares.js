import { arr, json, obj, ref } from "../helpers.js";

export const tag = { name: "Shares", description: "Time-limited share links and the access history" };

export default {
  "GET /api/shares": { summary: "Your share links (latest 500)", responses: { 200: json(obj({ shares: arr(ref("Share")) })) } },
  "POST /api/shares": {
    confirm: true,
    summary: "Create a share link",
    description: "Needs the `manage` role on the document. Choose fields, the file, or both.",
    body: ref("ShareInput"),
    responses: { 201: json(obj({ share: ref("Share") }), "Created") },
  },
  "DELETE /api/shares/{id}": { summary: "Cancel a share link", responses: { 200: json(obj({ share: ref("Share") })) } },
  "GET /api/shares/history": { summary: "Who opened your documents (latest 500)", responses: { 200: json(obj({ history: arr(ref("AccessLogEntry")) })) } },
};

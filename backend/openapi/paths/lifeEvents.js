import { arr, json, noContent, obj, ref } from "../helpers.js";

export const tag = { name: "Life events", description: "A personal timeline linked to documents" };

const event = json(obj({ event: ref("LifeEvent") }));

export default {
  "GET /api/life-events": { summary: "Your timeline, oldest first", responses: { 200: json(obj({ events: arr(ref("LifeEvent")) })) } },
  "POST /api/life-events": { summary: "Add a life event", body: ref("LifeEventInput"), responses: { 201: json(obj({ event: ref("LifeEvent") }), "Created") } },
  "GET /api/life-events/{id}": { summary: "One life event", responses: { 200: event } },
  "PUT /api/life-events/{id}": { summary: "Edit a life event", body: ref("LifeEventInput"), responses: { 200: event } },
  "DELETE /api/life-events/{id}": { summary: "Delete a life event", responses: { 204: noContent } },
};

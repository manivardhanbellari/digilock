import { arr, bool, date, id, json, noContent, obj, ref, str } from "../helpers.js";

export const tag = { name: "Reminders", description: "Custom reminders, automatic expiry reminders, and search" };

const group = str(null, { enum: ["Renewal", "Correction", "Application Deadline", "Child Vaccination", "Personal Event"] });

export default {
  "GET /api/reminders": {
    summary: "Reminders by date",
    description: "Custom reminders plus automatic ones for documents expiring within 90 days (or already expired).",
    responses: { 200: json(obj({ reminders: arr(ref("Reminder")) })) },
  },
  "POST /api/reminders": {
    summary: "Add a reminder",
    body: obj({ title: str(null, { maxLength: 150 }), group, date: date() }, ["title", "group", "date"]),
    responses: { 201: json(obj({ id: id() }), "Created") },
  },
  "PATCH /api/reminders/{id}": {
    summary: "Edit a reminder or mark it done",
    description: "Send at least one field. Automatic `expiry-…` reminders can't be edited.",
    body: obj({ done: bool(), title: str(null, { maxLength: 150 }), group, date: date() }),
    responses: { 200: json(obj({ reminder: ref("Reminder") })) },
  },
  "DELETE /api/reminders/{id}": { summary: "Delete a reminder", responses: { 204: noContent } },
  "GET /api/search": {
    query: { q: { schema: str(null, { maxLength: 100 }), required: true, description: "Text to find" } },
    summary: "Search documents (including numbers and custom fields), family, reminders and life events",
    responses: { 200: json(obj({ results: arr(ref("SearchResult"), { maxItems: 20 }) })) },
  },
};

import { arr, dateTime, id, int, json, noContent, obj, str } from "../helpers.js";

export const tag = { name: "Assistant", description: "Chat about your documents. Works on this server without AI, or with Claude when AI is turned on." };

const engine = str("Which engine answers", { enum: ["local", "claude"] });

export default {
  "GET /api/assistant/status": {
    summary: "Assistant engine and suggested questions",
    responses: { 200: json(obj({ engine, aiAvailable: { type: "boolean" }, aiEnabled: { type: "boolean" }, suggestions: arr(str()) })) },
  },
  "GET /api/assistant/conversations": {
    summary: "Your saved chats, newest first",
    responses: { 200: json(obj({ conversations: arr(obj({ id: id(), title: str(), messageCount: int(), updatedAt: dateTime() })) })) },
  },
  "GET /api/assistant/conversations/{id}": {
    summary: "One chat with its messages",
    responses: { 200: json(obj({ conversation: obj({ id: id(), title: str(), messages: arr({ type: "object" }), updatedAt: dateTime() }) })) },
  },
  "DELETE /api/assistant/conversations/{id}": { summary: "Delete a chat", responses: { 204: noContent } },
  "DELETE /api/assistant/conversations": { summary: "Delete all chats", responses: { 204: noContent } },
  "POST /api/assistant/chat": {
    limited: true,
    summary: "Send a message (streams the reply)",
    description: [
      "Responds with Server-Sent Events (`text/event-stream`). Events:",
      "- `start` `{ conversationId, engine }`",
      "- `activity` `{ tool, label }` while a tool runs",
      "- `delta` `{ text }` more reply text",
      "- `done` `{ conversationId, messageId, engine, text, cards, actions, sources, suggestions }`",
      "- `error` `{ error }`",
      "",
      "Leave out `conversationId` to start a new chat. Chats are encrypted at rest.",
    ].join("\n"),
    body: obj({ message: str(null, { maxLength: 2000, example: "What's expiring in the next 90 days?" }), conversationId: id("Continue this chat") }, ["message"]),
    responses: { 200: { description: "A stream of events", content: { "text/event-stream": { schema: { type: "string" } } } } },
  },
};

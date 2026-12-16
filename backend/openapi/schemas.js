// Shared response and request shapes. Areas may also define their own inline.
import { arr, bool, date, dateTime, id, int, obj, ref, str } from "./helpers.js";

const CATEGORIES = ["Identity", "Education", "Health", "Finance", "Vehicle", "Property", "Family", "Others"];
const LIFE_CATEGORIES = ["identity", "education", "career", "health", "finance", "property", "family", "other"];
const ROLES = ["view", "add", "manage"];
const person = obj({ name: str(), email: str(null, { format: "email" }) });

const fileInfo = { anyOf: [obj({ name: str(), type: str("Detected file type"), size: int("Bytes") }), { type: "null" }] };
const documentContent = {
  title: str(null, { example: "Aadhaar Card" }),
  category: str(null, { enum: CATEGORIES }),
  issueDate: date(),
  expiryDate: { anyOf: [date(), { type: "null" }] },
  number: str("Document number (encrypted at rest)"),
  customFields: arr(obj({ name: str(), value: str() })),
  file: fileInfo,
};

export const schemas = {
  Error: obj({ error: str("A message that can be shown to the user"), code: str("Machine-readable reason, when there is one") }, ["error"]),
  User: obj(
    {
      id: id(),
      name: str(),
      email: str(null, { format: "email" }),
      emailVerified: bool(),
      twoFactorEnabled: bool(),
      preferences: obj({ accessAlerts: bool(), reminderEmails: bool(), aiEnabled: bool("Allows sending documents to the AI service") }),
    },
    ["id", "name", "email"],
  ),
  UserResponse: obj({ user: ref("User") }, ["user"]),
  Health: obj({
    status: str(null, { enum: ["ok", "degraded"] }),
    db: str(null, { enum: ["ok", "down"] }),
    ai: bool("Whether the server has an AI key"),
    version: str(),
    uptime: int("Seconds since the server started"),
  }),
  Document: obj({
    id: id(),
    ownerId: id(),
    role: str("Your access to it", { enum: ["owner", ...ROLES] }),
    ...documentContent,
    versions: arr(obj({ id: id(), replacedAt: dateTime(), ...documentContent })),
  }),
  DocumentForm: obj(
    {
      title: str(null, { maxLength: 120 }),
      category: str(null, { enum: CATEGORIES }),
      number: str(null, { maxLength: 80 }),
      issueDate: date(),
      expiryDate: date("Optional"),
      customFields: str('JSON array of { "name", "value" }, up to 20', { example: '[{"name":"Name on card","value":"Asha Rao"}]' }),
      file: str("PDF, JPG, PNG or WebP, up to 10 MB", { format: "binary" }),
    },
    ["title", "category", "number", "issueDate"],
  ),
  Share: obj({
    id: id(),
    documentId: id(),
    documentTitle: str(),
    fields: arr(str()),
    includeFile: bool(),
    recipient: str(),
    purpose: str(),
    createdAt: dateTime(),
    expiresAt: dateTime(),
    status: str(null, { enum: ["Active", "Expired", "Revoked"] }),
    link: { anyOf: [str("Link to give the recipient; only while active"), { type: "null" }] },
  }),
  ShareInput: obj(
    {
      documentId: id(),
      fields: arr(str(), { description: 'Field names from the document, e.g. "Document Number"' }),
      includeFile: bool("Also share a watermarked copy of the file"),
      recipient: str(null, { maxLength: 120 }),
      purpose: str(null, { maxLength: 300 }),
      minutes: int("How long the link works", { minimum: 10, maximum: 129600 }),
    },
    ["documentId", "recipient", "purpose", "minutes"],
  ),
  AccessLogEntry: obj({
    id: id(), documentTitle: str(), viewer: str(), recipient: str(), purpose: str(), action: str(), fields: arr(str()), ip: str(), userAgent: str(), at: dateTime(),
  }),
  Reminder: obj({
    id: str("A record id, or expiry-<documentId> for automatic expiry reminders"),
    documentId: id("Only on automatic reminders"),
    title: str(),
    group: str(null, { enum: ["Expiry", "Renewal", "Correction", "Application Deadline", "Child Vaccination", "Personal Event"] }),
    date: date(),
    status: str(null, { enum: ["Overdue", "Urgent", "Upcoming", "Completed"] }),
    automatic: bool("Made from a document's expiry date"),
  }),
  LifeEvent: obj({
    id: id(),
    title: str(),
    description: str(),
    date: str("YYYY-MM-DD, or just a year", { example: "2014" }),
    category: str(null, { enum: LIFE_CATEGORIES }),
    importance: str(null, { enum: ["small", "important", "major"] }),
    documentIds: arr(id()),
  }),
  LifeEventInput: obj(
    {
      title: str(null, { maxLength: 150 }),
      description: str(null, { maxLength: 2000 }),
      date: str("YYYY-MM-DD, or just a year"),
      category: str(null, { enum: LIFE_CATEGORIES }),
      importance: str(null, { enum: ["small", "important", "major"] }),
      documentIds: arr(id(), { maxItems: 20, description: "Your own documents" }),
    },
    ["title", "date", "category", "importance"],
  ),
  ConsentRequest: obj({
    id: id(), organization: str(), document: str(), fields: str(), purpose: str(), minutes: int(),
    status: str(null, { enum: ["Pending", "Approved", "Rejected", "Cancelled"] }), createdAt: dateTime(),
  }),
  FamilyMember: obj({
    id: id(), name: str(), relation: str(), email: str(), role: str(null, { enum: ROLES }), status: str(null, { enum: ["Invited", "Active"] }),
  }),
  FamilyAccess: obj({ id: id(), ownerId: id(), role: str(null, { enum: ROLES }), relation: str(), owner: { anyOf: [person, { type: "null" }] } }),
  EmergencyCard: obj({
    bloodGroup: str(), allergies: str(), conditions: str(), medicines: str(), contactName: str(), contactPhone: str(),
  }),
  EmergencyStatus: str("Ready: nobody asked. Waiting: asked, opens at opensAt. Open: access granted.", { enum: ["Ready", "Waiting", "Open"] }),
  Session: obj({ id: id(), userAgent: str(), ip: str(), lastUsedAt: dateTime(), createdAt: dateTime(), current: bool("This browser") }),
  SearchResult: obj({ type: str(null, { enum: ["Document", "Family", "Reminder", "Life event"] }), title: str(), detail: str(), to: str("App page to open") }),
  Person: person,
};

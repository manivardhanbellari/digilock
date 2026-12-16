// What the assistant may read: the user's own vault, plus family vaults they
// joined and emergency vaults that have opened for them (same rules as getRole).
import { AccessLog, Document, EmergencyContact, FamilyLink, User } from "../../models/index.js";
import { decryptJson } from "../crypto.js";
import { daysUntil } from "../dates.js";
import { isId } from "../http.js";
import { mask, maskDigits } from "./text.js";

const EXPIRING_DAYS = 60;

export async function accessibleVaults(user) {
  const [links, emergency] = await Promise.all([
    FamilyLink.find({ memberId: user._id, status: "Active" }),
    user.emailVerified
      ? EmergencyContact.find({ contactEmail: user.email, requestedBy: user._id, opensAt: { $lte: new Date() } })
      : [],
  ]);
  const others = new Map();
  for (const link of links) others.set(String(link.ownerId), link.role);
  for (const contact of emergency) if (!others.has(String(contact.ownerId))) others.set(String(contact.ownerId), "view");
  const names = await User.find({ _id: { $in: [...others.keys()] } }).select("name");
  const nameOf = new Map(names.map((u) => [String(u._id), u.name]));
  return [
    { ownerId: String(user._id), role: "owner", name: "You" },
    ...[...others].map(([ownerId, role]) => ({ ownerId, role, name: nameOf.get(ownerId) || "Family member" })),
  ];
}

export const expiryStatus = (days) =>
  days === null ? "No expiry" : days < 0 ? "Expired" : days === 0 ? "Expires today" : days <= EXPIRING_DAYS ? "Expires soon" : "Valid";

// A document as the assistant sees it: never the full number
export function viewDocument(doc, vault) {
  const { number, customFields } = decryptJson(doc.secret);
  const daysLeft = doc.expiryDate ? daysUntil(doc.expiryDate) : null;
  return {
    id: String(doc._id),
    title: doc.title,
    category: doc.category,
    issueDate: doc.issueDate,
    expiryDate: doc.expiryDate || null,
    daysLeft,
    status: expiryStatus(daysLeft),
    maskedNumber: mask(number),
    hasFile: Boolean(doc.file?.id),
    owner: vault.role === "owner" ? null : vault.name,
    ownerId: vault.ownerId,
    role: vault.role,
    fields: customFields.map(({ name, value }) => ({ name, value: maskDigits(value) })),
  };
}

// Documents across the vaults; family and emergency reads are logged for their owner
export async function loadDocuments(req, vaults, { action = "Searched documents with the assistant" } = {}) {
  const byOwner = new Map(vaults.map((vault) => [vault.ownerId, vault]));
  const docs = await Document.find({ userId: { $in: [...byOwner.keys()] } }).sort({ createdAt: -1 });
  const others = vaults.filter((vault) => vault.role !== "owner" && docs.some((doc) => String(doc.userId) === vault.ownerId));
  await Promise.all(others.map((vault) => logRead(req, vault.ownerId, "All documents", action)));
  return docs.map((doc) => viewDocument(doc, byOwner.get(String(doc.userId))));
}

export async function loadDocument(req, vaults, id) {
  if (!isId(id)) return null;
  const doc = await Document.findById(id);
  const vault = doc && vaults.find((v) => v.ownerId === String(doc.userId));
  if (!vault) return null; // looks exactly like a missing document
  if (vault.role !== "owner") await logRead(req, vault.ownerId, doc.title, "Viewed details with the assistant", doc._id);
  return viewDocument(doc, vault);
}

const logRead = (req, ownerId, documentTitle, action, documentId) =>
  AccessLog.create({
    ownerId, documentId, documentTitle, action,
    viewer: `${req.user.name} (${req.user.email})`,
    purpose: "Family or emergency access",
    ip: req.ip,
    userAgent: (req.headers["user-agent"] || "").slice(0, 300),
  });

// What a document card in the chat needs
export const documentCard = (doc) => ({
  type: "document",
  id: doc.id,
  title: doc.title,
  category: doc.category,
  maskedNumber: doc.maskedNumber,
  expiryDate: doc.expiryDate,
  daysLeft: doc.daysLeft,
  status: doc.status,
  owner: doc.owner,
  to: `/documents/${doc.id}`,
});

// The short form sent to Claude
export const slimDocument = ({ id, title, category, expiryDate, daysLeft, status, maskedNumber, owner }) => ({
  id, title, category, expiryDate, daysLeft, status, maskedNumber, owner: owner || "you",
});

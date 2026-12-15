// Consent requests, family access and emergency access. All three match people
// by email address, so they need a verified one.
import express from "express";
import { env } from "../config/env.js";
import { decryptJson, encryptJson, hashToken, randomToken } from "../lib/crypto.js";
import { email, fail, findOr404, handle, integer, oneOf, text } from "../lib/http.js";
import { sendMail } from "../lib/mail.js";
import { createShare, MAX_MINUTES, toPublicShare } from "../lib/shares.js";
import { requireAuth, requireRecentConfirmation, requireVerifiedEmail } from "../middleware/auth.js";
import { emailLimiter } from "../middleware/rateLimit.js";
import { ConsentRequest, EmergencyContact, FamilyLink, ROLES, Share, User } from "../models/index.js";

const router = express.Router();
router.use(["/requests", "/family", "/emergency"], requireAuth);

const namesById = async (ids) => {
  const users = await User.find({ _id: { $in: ids } }).select("name email");
  return new Map(users.map((user) => [String(user._id), { name: user.name, email: user.email }]));
};

function otherPerson(req) {
  const address = email(req.body.email);
  return address === req.user.email ? fail(400, "Please enter someone else's email") : address;
}

// Reports a duplicate as a clear message instead of a server error
async function createUnique(Model, data, message) {
  try {
    return await Model.create(data);
  } catch (error) {
    if (error.code === 11000) fail(400, message);
    throw error;
  }
}

/* Consent requests */

const toPublicRequest = (r) => ({
  id: r._id, organization: r.organization, document: r.document, fields: r.fields, purpose: r.purpose,
  minutes: r.minutes, status: r.status, createdAt: r.createdAt,
});

router.get("/requests", handle(async (req, res) => {
  const [received, sent] = await Promise.all([
    req.user.emailVerified ? ConsentRequest.find({ targetEmail: req.user.email, status: { $ne: "Cancelled" } }).sort({ createdAt: -1 }) : [],
    ConsentRequest.find({ requesterId: req.userId }).sort({ createdAt: -1 }),
  ]);
  const people = await namesById(received.map((r) => r.requesterId));
  const shares = await Share.find({ _id: { $in: sent.map((r) => r.shareId).filter(Boolean) } });
  const shareById = new Map(shares.map((share) => [String(share._id), toPublicShare(share)]));
  res.json({
    received: received.map((r) => ({ ...toPublicRequest(r), requester: people.get(String(r.requesterId)) || null })),
    sent: sent.map((r) => {
      const share = shareById.get(String(r.shareId));
      return { ...toPublicRequest(r), email: r.targetEmail, share: share ? { status: share.status, link: share.link, expiresAt: share.expiresAt } : null };
    }),
  });
}));

router.post("/requests", requireVerifiedEmail, emailLimiter, handle(async (req, res) => {
  const request = await ConsentRequest.create({
    requesterId: req.userId,
    targetEmail: otherPerson(req),
    organization: text(req.body.organization, "Your name or organisation", { max: 120 }),
    document: text(req.body.document, "Document", { max: 120 }),
    fields: text(req.body.fields, "Fields", { max: 300 }),
    purpose: text(req.body.purpose, "Purpose", { max: 300 }),
    minutes: integer(req.body.minutes, "Duration in minutes", 10, MAX_MINUTES),
  });
  await sendMail(request.targetEmail, "Someone requested a document", `${req.user.name} (${req.user.email}) asked to see your ${request.document}.\nPurpose: ${request.purpose}\n\nReview it: ${env.APP_URL}/consents`);
  res.status(201).json({ request: toPublicRequest(request) });
}));

router.delete("/requests/:id", handle(async (req, res) => {
  const request = await findOr404(ConsentRequest, req.params.id, { requesterId: req.userId, status: "Pending" }, "Request");
  request.status = "Cancelled";
  await request.save();
  res.status(204).end();
}));

const receivedRequest = (req) =>
  findOr404(ConsentRequest, req.params.id, { targetEmail: req.user.email, status: "Pending" }, "Request");

router.post("/requests/:id/approve", requireVerifiedEmail, requireRecentConfirmation, handle(async (req, res) => {
  const request = await receivedRequest(req);
  const share = await createShare(req, { recipient: request.organization, purpose: request.purpose, minutes: req.body.minutes ?? request.minutes });
  // Only one decision counts if two arrive together
  const { modifiedCount } = await ConsentRequest.updateOne({ _id: request._id, status: "Pending" }, { status: "Approved", shareId: share._id });
  if (!modifiedCount) {
    await share.deleteOne();
    fail(409, "This request was already answered");
  }
  const requester = await User.findById(request.requesterId);
  if (requester) await sendMail(requester.email, "Your document request was approved", `Open it from Sent Requests: ${env.APP_URL}/consents?tab=sent`);
  res.json({ share: toPublicShare(share) });
}));

router.post("/requests/:id/reject", requireVerifiedEmail, handle(async (req, res) => {
  const request = await receivedRequest(req);
  await ConsentRequest.updateOne({ _id: request._id, status: "Pending" }, { status: "Rejected" });
  res.status(204).end();
}));

/* Family */

const toPublicMember = (m) => ({ id: m._id, name: m.name, relation: m.relation, email: m.memberEmail, role: m.role, status: m.status });

router.get("/family", handle(async (req, res) => {
  const [members, joined, invitations] = await Promise.all([
    FamilyLink.find({ ownerId: req.userId }).sort({ createdAt: 1 }),
    FamilyLink.find({ memberId: req.userId, status: "Active" }),
    req.user.emailVerified ? FamilyLink.find({ memberEmail: req.user.email, status: "Invited" }) : [],
  ]);
  const people = await namesById([...joined, ...invitations].map((link) => link.ownerId));
  const asOwner = (link) => ({ id: link._id, ownerId: link.ownerId, role: link.role, relation: link.relation, owner: people.get(String(link.ownerId)) || null });
  res.json({ members: members.map(toPublicMember), joined: joined.map(asOwner), invitations: invitations.map(asOwner) });
}));

router.post("/family", requireVerifiedEmail, requireRecentConfirmation, emailLimiter, handle(async (req, res) => {
  const link = await createUnique(FamilyLink, {
    ownerId: req.userId,
    memberEmail: otherPerson(req),
    name: text(req.body.name, "Name", { max: 100 }),
    relation: text(req.body.relation, "Relation", { max: 50 }),
    role: oneOf(req.body.role, ROLES, "permission"),
  }, "This person is already in your family group");
  await sendMail(link.memberEmail, "Family invitation", `${req.user.name} (${req.user.email}) invited you to their DigiNest family group.\n\nLog in or register with this email address to accept: ${env.APP_URL}/family`);
  res.status(201).json({ member: toPublicMember(link) });
}));

router.patch("/family/:id", requireRecentConfirmation, handle(async (req, res) => {
  const link = await findOr404(FamilyLink, req.params.id, { ownerId: req.userId }, "Family member");
  link.role = oneOf(req.body.role, ROLES, "permission");
  await link.save();
  res.json({ member: toPublicMember(link) });
}));

router.post("/family/:id/accept", requireVerifiedEmail, handle(async (req, res) => {
  const link = await findOr404(FamilyLink, req.params.id, { memberEmail: req.user.email, status: "Invited" }, "Invitation");
  link.set({ status: "Active", memberId: req.userId });
  await link.save();
  res.status(204).end();
}));

// The owner removes someone, or a member leaves or declines
router.delete("/family/:id", handle(async (req, res) => {
  const mine = [{ ownerId: req.userId }, { memberId: req.userId }];
  if (req.user.emailVerified) mine.push({ memberEmail: req.user.email, status: "Invited" });
  const link = await findOr404(FamilyLink, req.params.id, { $or: mine }, "Family member");
  await link.deleteOne();
  res.status(204).end();
}));

/* Emergency access */

const CARD_FIELDS = ["bloodGroup", "allergies", "conditions", "medicines", "contactName", "contactPhone"];
const cardLink = (user) => (user.emergencyCardToken ? `${env.APP_URL}/card#${decryptJson(user.emergencyCardToken)}` : null);
const emergencyStatus = (c) => (!c.opensAt ? "Ready" : c.opensAt > new Date() ? "Waiting" : "Open");

router.get("/emergency", handle(async (req, res) => {
  const [contacts, trustedBy] = await Promise.all([
    EmergencyContact.find({ ownerId: req.userId }),
    req.user.emailVerified ? EmergencyContact.find({ contactEmail: req.user.email }) : [],
  ]);
  const people = await namesById(trustedBy.map((c) => c.ownerId));
  res.json({
    contacts: contacts.map((c) => ({ id: c._id, name: c.name, email: c.contactEmail, waitDays: c.waitDays, opensAt: c.opensAt || null, status: emergencyStatus(c) })),
    trustedBy: trustedBy.map((c) => ({ id: c._id, ownerId: c.ownerId, owner: people.get(String(c.ownerId)) || null, waitDays: c.waitDays, opensAt: c.opensAt || null, status: emergencyStatus(c) })),
    card: req.user.emergencyCard ? decryptJson(req.user.emergencyCard) : null,
    cardLink: cardLink(req.user),
  });
}));

router.post("/emergency/contacts", requireVerifiedEmail, requireRecentConfirmation, emailLimiter, handle(async (req, res) => {
  const contact = await createUnique(EmergencyContact, {
    ownerId: req.userId,
    contactEmail: otherPerson(req),
    name: text(req.body.name, "Name", { max: 100 }),
    waitDays: integer(req.body.waitDays, "Waiting days", 1, 30),
  }, "This person is already an emergency contact");
  await sendMail(contact.contactEmail, "You are an emergency contact", `${req.user.name} (${req.user.email}) chose you as an emergency contact on DigiNest. Log in or register with this email address to see it: ${env.APP_URL}/emergency`);
  res.status(201).json({ id: contact._id });
}));

router.delete("/emergency/contacts/:id", handle(async (req, res) => {
  const contact = await findOr404(EmergencyContact, req.params.id, { ownerId: req.userId }, "Contact");
  await contact.deleteOne();
  res.status(204).end();
}));

router.post("/emergency/contacts/:id/request", requireVerifiedEmail, emailLimiter, handle(async (req, res) => {
  const contact = await findOr404(EmergencyContact, req.params.id, { contactEmail: req.user.email }, "Contact");
  if (contact.opensAt) fail(400, "You already asked for access");
  contact.set({ requestedBy: req.userId, opensAt: new Date(Date.now() + contact.waitDays * 86_400_000) });
  await contact.save();
  const owner = await User.findById(contact.ownerId);
  if (owner) await sendMail(owner.email, "Emergency access requested", `${req.user.name} (${req.user.email}) asked for emergency access to your documents.\nIt opens on ${contact.opensAt.toUTCString()} unless you refuse: ${env.APP_URL}/emergency`);
  res.json({ opensAt: contact.opensAt });
}));

router.post("/emergency/contacts/:id/refuse", handle(async (req, res) => {
  const contact = await findOr404(EmergencyContact, req.params.id, { ownerId: req.userId }, "Contact");
  contact.set({ requestedBy: undefined, opensAt: undefined });
  await contact.save();
  res.status(204).end();
}));

router.put("/emergency/card", handle(async (req, res) => {
  const card = Object.fromEntries(CARD_FIELDS.map((key) => [key, text(req.body[key], key, { max: 300, optional: true })]));
  req.user.emergencyCard = encryptJson(card);
  if (req.body.public !== true) req.user.set({ emergencyCardToken: undefined, emergencyCardHash: undefined });
  else if (!req.user.emergencyCardToken) {
    const token = randomToken();
    req.user.set({ emergencyCardToken: encryptJson(token), emergencyCardHash: hashToken(token) });
  }
  await req.user.save();
  res.json({ card, cardLink: cardLink(req.user) });
}));

export default router;

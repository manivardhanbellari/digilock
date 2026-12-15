import { AccessLog, EmergencyContact, FamilyLink, ROLES } from "../models/index.js";
import { fail, isId } from "./http.js";

// What userId may do with ownerId's documents: "owner", a family role, or null
export async function getRole(user, ownerId) {
  if (String(user._id) === String(ownerId)) return "owner";
  const link = await FamilyLink.findOne({ ownerId, memberId: user._id, status: "Active" });
  if (link) return link.role;
  const emergency = await EmergencyContact.findOne({
    ownerId,
    contactEmail: user.email,
    requestedBy: user._id,
    opensAt: { $lte: new Date() },
  });
  return emergency && user.emailVerified ? "view" : null;
}

export const allows = (role, needed) =>
  role === "owner" || (role !== null && ROLES.indexOf(role) >= ROLES.indexOf(needed));

// The owner chosen with ?owner=, or the user. Refuses without the needed role.
export async function resolveOwner(req, needed) {
  const ownerId = req.query.owner ?? String(req.userId);
  const role = isId(ownerId) ? await getRole(req.user, ownerId) : null;
  if (!role) fail(404, "Account not found");
  if (!allows(role, needed)) fail(403, "You don't have permission to do that");
  return { ownerId, role };
}

export const logAccess = (req, entry) =>
  AccessLog.create({ ip: req.ip, userAgent: (req.headers["user-agent"] || "").slice(0, 300), ...entry });

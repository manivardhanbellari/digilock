import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const { Schema } = mongoose;
const { ObjectId } = Schema.Types;
const owner = { type: ObjectId, ref: "User", required: true, index: true };
// MongoDB deletes the record once this date passes
const expiring = { type: Date, required: true, index: { expireAfterSeconds: 0 } };

export const CATEGORIES = ["Identity", "Education", "Health", "Finance", "Vehicle", "Property", "Family", "Others"];
export const ROLES = ["view", "add", "manage"];

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },
    emailVerified: { type: Boolean, default: false },
    twoFactor: {
      enabled: { type: Boolean, default: false },
      secret: String, // encrypted
      pendingSecret: String, // encrypted, until the first code is confirmed
      lastStep: { type: Number, default: 0 },
      recoveryHashes: [String],
    },
    knownDevices: [String],
    preferences: {
      accessAlerts: { type: Boolean, default: true },
      reminderEmails: { type: Boolean, default: true },
      aiEnabled: { type: Boolean, default: false },
    },
    emergencyCard: String, // encrypted
    emergencyCardToken: String, // encrypted
    emergencyCardHash: { type: String, index: true, sparse: true },
  },
  { timestamps: true },
);

userSchema.pre("save", async function () {
  if (this.isModified("password")) this.password = await bcrypt.hash(this.password, 10);
});
userSchema.methods.comparePassword = function (input) {
  return bcrypt.compare(input, this.password);
};

const sessionSchema = new Schema(
  {
    userId: owner,
    tokenHash: { type: String, required: true, unique: true },
    userAgent: String,
    ip: String,
    lastUsedAt: { type: Date, default: Date.now },
    confirmedAt: Date, // last time the user proved their identity again
    expiresAt: expiring,
  },
  { timestamps: true },
);

const emailTokenSchema = new Schema({
  userId: owner,
  type: { type: String, enum: ["verify", "reset"], required: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: expiring,
});

const fileFields = { id: ObjectId, name: String, type: { type: String }, size: Number };
const contentFields = {
  title: { type: String, required: true },
  category: { type: String, required: true, enum: CATEGORIES },
  issueDate: { type: String, required: true },
  expiryDate: String,
  secret: { type: String, required: true }, // encrypted { number, customFields }
  file: fileFields,
};

const documentSchema = new Schema(
  {
    userId: owner,
    ...contentFields,
    versions: [new Schema({ ...contentFields, replacedAt: { type: Date, required: true } })],
    remindersSent: [String],
  },
  { timestamps: true },
);

// The vault list, newest first, and the hourly expiry check (only documents that expire)
documentSchema.index({ userId: 1, createdAt: -1 });
documentSchema.index({ expiryDate: 1 }, { partialFilterExpression: { expiryDate: { $exists: true } } });

// File contents live in their own collection so listing documents stays fast.
const documentFileSchema = new Schema({ userId: owner, data: { type: Buffer, required: true } });

const shareSchema = new Schema(
  {
    ownerId: owner,
    documentId: { type: ObjectId, required: true, index: true },
    documentTitle: String,
    fields: [String],
    includeFile: { type: Boolean, default: false },
    recipient: { type: String, required: true },
    purpose: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    revokedAt: Date,
    tokenHash: { type: String, required: true, unique: true },
    token: { type: String, required: true }, // encrypted, so the owner can copy the link again
  },
  { timestamps: true, suppressReservedKeysWarning: true },
);
shareSchema.index({ ownerId: 1, createdAt: -1 });

const accessLogSchema = new Schema(
  {
    ownerId: owner,
    shareId: ObjectId,
    documentId: ObjectId,
    documentTitle: String,
    viewer: String,
    recipient: String,
    purpose: String,
    action: String,
    fields: [String],
    ip: String,
    userAgent: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
accessLogSchema.index({ ownerId: 1, createdAt: -1 });

const consentRequestSchema = new Schema(
  {
    requesterId: owner,
    targetEmail: { type: String, required: true, index: true },
    organization: { type: String, required: true },
    document: { type: String, required: true },
    fields: { type: String, required: true },
    purpose: { type: String, required: true },
    minutes: { type: Number, required: true },
    status: { type: String, enum: ["Pending", "Approved", "Rejected", "Cancelled"], default: "Pending" },
    shareId: ObjectId,
  },
  { timestamps: true },
);
// Received requests (by email) and sent requests (by requester), newest first
consentRequestSchema.index({ targetEmail: 1, createdAt: -1 });
consentRequestSchema.index({ requesterId: 1, createdAt: -1 });

const familyLinkSchema = new Schema(
  {
    ownerId: owner,
    memberEmail: { type: String, required: true, index: true },
    memberId: { type: ObjectId, index: true },
    name: { type: String, required: true },
    relation: { type: String, required: true },
    role: { type: String, enum: ROLES, default: "view" },
    status: { type: String, enum: ["Invited", "Active"], default: "Invited" },
  },
  { timestamps: true },
);
familyLinkSchema.index({ ownerId: 1, memberEmail: 1 }, { unique: true });
// Checked on every family member's document request
familyLinkSchema.index({ memberId: 1, ownerId: 1, status: 1 });

const reminderSchema = new Schema(
  {
    userId: owner,
    title: { type: String, required: true },
    group: { type: String, required: true },
    date: { type: String, required: true },
    done: { type: Boolean, default: false },
    emailed: { type: Boolean, default: false },
  },
  { timestamps: true },
);
// The hourly job looks only at reminders that still need an email
reminderSchema.index({ done: 1, emailed: 1 });

const lifeEventSchema = new Schema({
  userId: owner,
  date: { type: String, required: true },
  category: { type: String, required: true },
  importance: { type: String, required: true },
  secret: { type: String, required: true }, // encrypted { title, description }
  documentIds: [ObjectId],
});
lifeEventSchema.index({ userId: 1, date: 1 });

const emergencyContactSchema = new Schema(
  {
    ownerId: owner,
    contactEmail: { type: String, required: true, index: true },
    name: { type: String, required: true },
    waitDays: { type: Number, required: true },
    requestedBy: ObjectId,
    opensAt: Date, // set while a request is waiting or open
  },
  { timestamps: true },
);
emergencyContactSchema.index({ ownerId: 1, contactEmail: 1 }, { unique: true });

export const User = mongoose.model("User", userSchema);
export const Session = mongoose.model("Session", sessionSchema);
export const EmailToken = mongoose.model("EmailToken", emailTokenSchema);
export const LifeEvent = mongoose.model("LifeEvent", lifeEventSchema);
export const Document = mongoose.model("Document", documentSchema);
export const DocumentFile = mongoose.model("DocumentFile", documentFileSchema);
export const Share = mongoose.model("Share", shareSchema);
export const AccessLog = mongoose.model("AccessLog", accessLogSchema);
export const ConsentRequest = mongoose.model("ConsentRequest", consentRequestSchema);
export const FamilyLink = mongoose.model("FamilyLink", familyLinkSchema);
export const Reminder = mongoose.model("Reminder", reminderSchema);
export const EmergencyContact = mongoose.model("EmergencyContact", emergencyContactSchema);

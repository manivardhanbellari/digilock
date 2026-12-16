import mongoose from "mongoose";

const { Schema } = mongoose;

// One per user. Answers from onboarding are encrypted; only flags and dismissals are plain.
const profileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    secret: String, // encrypted profile (see lib/personalization/profile.js)
    completed: { type: Boolean, default: false },
    completedAt: Date,
    dismissed: [{ _id: false, id: { type: String, required: true }, until: Date }],
  },
  { timestamps: true },
);

export const Profile = mongoose.model("Profile", profileSchema);

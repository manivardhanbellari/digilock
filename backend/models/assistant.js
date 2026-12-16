import mongoose from "mongoose";

const { Schema } = mongoose;

// One chat with the assistant. The title and messages are encrypted together
// in `secret` ({ title, messages: [{ role, text, cards, actions, engine, at }] }).
const conversationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    secret: { type: String, required: true },
    messageCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const Conversation = mongoose.model("AssistantConversation", conversationSchema);

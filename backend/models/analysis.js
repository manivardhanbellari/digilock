import mongoose from "mongoose";

const { Schema } = mongoose;
const { ObjectId } = Schema.Types;

// What was read from a document's file. One per document, replaced when the file changes.
const documentAnalysisSchema = new Schema(
  {
    documentId: { type: ObjectId, required: true, unique: true },
    userId: { type: ObjectId, ref: "User", required: true, index: true },
    fileId: ObjectId, // the file that was (or is being) read
    status: { type: String, enum: ["pending", "done", "failed"], required: true },
    engine: { type: String, enum: ["local", "claude"] },
    secret: String, // encrypted { documentType, typeLabel, typeConfidence, category, title, fields, warnings, quality, method }
    error: String,
    startedAt: Date,
    analysedAt: Date,
  },
  { timestamps: true },
);

export const DocumentAnalysis = mongoose.model("DocumentAnalysis", documentAnalysisSchema);

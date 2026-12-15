import multer from "multer";
import { DocumentFile } from "../models/index.js";
import { decrypt, encrypt } from "./crypto.js";
import { fail, HttpError } from "./http.js";

// MongoDB records are limited to 16 MB
const MAX_FILE_MB = 10;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: 1 },
  defParamCharset: "utf8",
}).single("file");

export const receiveUpload = (req, res, next) =>
  upload(req, res, (error) => {
    if (!error) return next();
    const tooLarge = error.code === "LIMIT_FILE_SIZE";
    next(new HttpError(400, tooLarge ? `File is too large (maximum ${MAX_FILE_MB} MB)` : "Upload failed"));
  });

// Check the contents, because the name and type sent by the browser can be faked
export function detectFileType(data) {
  const startsWith = (bytes) => data.subarray(0, bytes.length).equals(Buffer.from(bytes));
  const part = (start, end) => data.subarray(start, end).toString("latin1");

  if (part(0, 5) === "%PDF-") return "application/pdf";
  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (part(0, 4) === "RIFF" && part(8, 12) === "WEBP") return "image/webp";
  return fail(400, "Please upload a PDF, JPG, PNG or WebP file");
}

export async function storeFile(userId, upload) {
  const type = detectFileType(upload.buffer);
  const stored = await DocumentFile.create({ userId, data: encrypt(upload.buffer) });
  return { id: stored._id, name: upload.originalname.slice(0, 200), type, size: upload.size };
}

export async function readFile(file) {
  const stored = file?.id && (await DocumentFile.findById(file.id));
  return stored ? decrypt(stored.data) : fail(404, "File not found");
}

export function sendFile(res, type, data) {
  res.set({ "Content-Type": type, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" });
  res.send(data);
}

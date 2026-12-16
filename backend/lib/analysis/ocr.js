// Reads text from images (Tesseract, English and Hindi) and PDFs (text layer only).
import { mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { createWorker } from "tesseract.js";
import { extractText, getDocumentProxy } from "unpdf";

const OCR_TIMEOUT_MS = 60_000;
// The worker holds ~100 MB, so let it go when idle. Tests exit faster with a short wait.
const IDLE_MS = process.env.NODE_ENV === "test" ? 500 : 5 * 60_000;
const CACHE = path.join(os.tmpdir(), "diginest-tesseract");

let workerPromise = null;
let idleTimer = null;
let queue = Promise.resolve();

function getWorker() {
  clearTimeout(idleTimer);
  if (!workerPromise) {
    mkdirSync(CACHE, { recursive: true });
    // Language data downloads once into the cache folder
    workerPromise = createWorker(["eng", "hin"], 1, { cachePath: CACHE, errorHandler: () => {} }).catch((error) => {
      workerPromise = null;
      throw error;
    });
  }
  return workerPromise;
}

async function resetWorker() {
  const pending = workerPromise;
  workerPromise = null;
  if (pending) await pending.then((w) => w.terminate()).catch(() => {});
}

function scheduleIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(resetWorker, IDLE_MS);
  idleTimer.unref();
}

export const shutdownOcr = () => {
  clearTimeout(idleTimer);
  return resetWorker();
};

// Greyscale, stretch contrast and bring the text to a size Tesseract reads well
export async function prepareImage(data) {
  const image = sharp(data, { failOn: "none" }).rotate();
  const { width = 0 } = await image.metadata();
  const target = width < 1200 ? 1600 : width > 2600 ? 2400 : null;
  let pipeline = image.greyscale().normalise();
  if (target) pipeline = pipeline.resize({ width: target, kernel: "lanczos3" });
  return pipeline.sharpen().png().toBuffer();
}

// Size, brightness and sharpness, used to warn about photos that are hard to read
export async function imageQuality(data) {
  const image = sharp(data, { failOn: "none" }).rotate();
  const { width = 0, height = 0 } = await image.metadata();
  const { data: pixels, info } = await image.clone().greyscale().resize({ width: 1000 }).raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, channels = info.channels;
  const at = (x, y) => pixels[(y * w + x) * channels];
  // Variance of the Laplacian: few sharp edges, i.e. a low value, means blur
  let sum = 0, sumSq = 0, total = 0, count = 0;
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const v = at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1) - 4 * at(x, y);
      sum += v;
      sumSq += v * v;
      total += at(x, y);
      count += 1;
    }
  }
  const mean = total / count;
  const sharpness = Math.round(sumSq / count - (sum / count) ** 2);
  return { width, height, brightness: Math.round(mean), sharpness };
}

function withTimeout(promise, ms, message) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); }),
  ]).finally(() => clearTimeout(timer));
}

// Lets tests skip the slow real OCR
let override = null;
export const setOcrOverride = (fn) => {
  override = fn;
};

/** OCR an image. Returns { text, confidence (0-100) }. Runs one image at a time. */
export function ocrImage(data) {
  if (override) return Promise.resolve(override(data));
  const run = async () => {
    const prepared = await prepareImage(data);
    const worker = await getWorker();
    try {
      const { data: result } = await withTimeout(worker.recognize(prepared), OCR_TIMEOUT_MS, "Reading the image took too long");
      return { text: result.text || "", confidence: result.confidence ?? 0 };
    } catch (error) {
      await resetWorker(); // a timed-out worker may still be busy
      throw error;
    } finally {
      scheduleIdle();
    }
  };
  const result = queue.then(run, run);
  queue = result.catch(() => {});
  return result;
}

/** Text layer of a PDF. Scanned PDFs have none. */
export async function pdfText(data) {
  const pdf = await getDocumentProxy(new Uint8Array(data));
  const { totalPages, text } = await extractText(pdf, { mergePages: true });
  return { text: text || "", pages: totalPages };
}

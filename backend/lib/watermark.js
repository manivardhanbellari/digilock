import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { fail } from "./http.js";

const escapeXml = (value) => value.replace(/[<>&"']/g, (char) => `&#${char.charCodeAt(0)};`);

// Repeats the text diagonally across a transparent picture
function overlay(label, width, height) {
  const size = Math.max(10, Math.round(Math.min(width, height) / 28));
  const rowHeight = size * 7;
  const rows = [];
  for (let y = -height; y < height * 2; y += rowHeight) {
    rows.push(`<text x="${-width}" y="${y}">${escapeXml(`${label}     `.repeat(12))}</text>`);
  }
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
      `<g transform="rotate(-30 ${width / 2} ${height / 2})" font-family="sans-serif" font-size="${size}" fill="#b91c1c" fill-opacity="0.35" xml:space="preserve">${rows.join("")}</g></svg>`,
  );
}

async function watermarkPdf(data, label) {
  const pdf = await PDFDocument.load(data);
  const images = new Map();
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    const key = `${Math.round(width)}x${Math.round(height)}`;
    if (!images.has(key)) {
      const png = await sharp(overlay(label, Math.round(width), Math.round(height)), { density: 144 }).png().toBuffer();
      images.set(key, await pdf.embedPng(png));
    }
    page.drawImage(images.get(key), { x: 0, y: 0, width, height });
  }
  return Buffer.from(await pdf.save());
}

async function watermarkImage(data, label) {
  // rotate() applies the camera's orientation; output drops location and other metadata
  const upright = await sharp(data).rotate().toBuffer({ resolveWithObject: true });
  const { width, height } = upright.info;
  return sharp(upright.data).composite([{ input: overlay(label, width, height) }]).toBuffer();
}

export async function watermark(type, data, label) {
  try {
    return await (type === "application/pdf" ? watermarkPdf(data, label) : watermarkImage(data, label));
  } catch (error) {
    // Never fall back to the original, unmarked file
    console.error("Watermark failed:", error.message);
    return fail(422, "This file can't be shared because it could not be watermarked");
  }
}

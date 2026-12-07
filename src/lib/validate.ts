import sharp from "sharp";
import { LIMITS } from "./config";

/** Keep letters (incl. Devanagari), numbers, space and a few safe symbols. */
export function cleanName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N} ._'-]/gu, "") // drops control chars, slashes, quotes, <>, CR/LF
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, LIMITS.maxNameLength);
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Detect the REAL type from the first bytes (never trust extension / Content-Type). */
function sniff(buf: Buffer): "jpeg" | "png" | "webp" | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

/**
 * Validate and RE-ENCODE. Decoding with sharp proves it is a real image, and
 * re-encoding strips EXIF (GPS location!), ICC blobs and anything smuggled
 * after the image data. Returns a clean JPEG.
 */
export async function sanitizeImage(buf: Buffer): Promise<Buffer | null> {
  if (buf.length === 0 || buf.length > LIMITS.serverMaxBytes) return null;
  if (!sniff(buf)) return null;
  try {
    return await sharp(buf, { limitInputPixels: 40_000_000, failOn: "error" })
      .rotate() // honour orientation before metadata is dropped
      .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer(); // no .withMetadata() → metadata stripped
  } catch {
    return null;
  }
}

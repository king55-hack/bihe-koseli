import imageCompression from "browser-image-compression";
import { LIMITS } from "./config";

/** Shrink a phone photo (often 5–12 MB) to ≤1600px and <1 MB. EXIF/GPS is dropped by the canvas re-encode. */
export async function compressPhoto(file: File): Promise<File> {
  const base = {
    maxWidthOrHeight: LIMITS.maxEdgePx,
    useWebWorker: true,
    fileType: "image/jpeg",
    initialQuality: 0.85,
  } as const;
  let out = await imageCompression(file, { ...base, maxSizeMB: 0.9 });
  if (out.size >= LIMITS.clientMaxBytes) {
    out = await imageCompression(out, { ...base, maxSizeMB: 0.6, initialQuality: 0.7 });
  }
  if (out.size >= LIMITS.clientMaxBytes) throw new Error("still too big");
  return new File([out], "photo.jpg", { type: "image/jpeg" });
}

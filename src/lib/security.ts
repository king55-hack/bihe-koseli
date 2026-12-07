import { timingSafeEqual } from "node:crypto";
import { PIN_LENGTH } from "./config";

/** Constant-time string compare (prevents timing attacks on the PIN). */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) {
    // Still burn a comparison so timing doesn't reveal the length mismatch.
    timingSafeEqual(ab, ab);
    return false;
  }
  return timingSafeEqual(ab, bb);
}

export function pinIsValid(candidate: unknown): boolean {
  const real = process.env.WEDDING_PIN;
  // misconfigured (not 4–6 digits, or length ≠ NEXT_PUBLIC_PIN_LENGTH) → fail closed
  if (!real || !new RegExp(`^\\d{${PIN_LENGTH}}$`).test(real)) return false;
  if (typeof candidate !== "string" || candidate.length !== PIN_LENGTH || !/^\d+$/.test(candidate)) return false;
  return safeEqual(candidate, real);
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] || req.headers.get("x-real-ip") || "unknown").trim();
}

/**
 * Tiny in-memory sliding-window limiter.
 * LIMITATION: each serverless instance has its own memory, so this slows
 * casual guessing but is not a hard guarantee. For a hard guarantee use a
 * shared store (Upstash Redis / Vercel KV). See README "Security notes".
 */
const buckets = new Map<string, number[]>();

export function hit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  buckets.set(key, arr);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return arr.length <= max; // true = allowed
}

export function isBlocked(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  return (buckets.get(key) ?? []).filter((t) => now - t < windowMs).length >= max;
}

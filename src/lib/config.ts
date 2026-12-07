/** Single place for names & limits. Safe to import from client AND server. */
export const APP = {
  nameEn: "BiheKoseli",
  nameNe: "बिहे कोसेली",
} as const;

/** The couple's names are NOT in the code. They come from the hosting settings (see lib/couple.ts) and are sent to a
 *  guest only after the right code. Everyone else sees these general words. */
export type Couple = { groomEn: string; groomNe: string; brideEn: string; brideNe: string };
export const GENERIC_COUPLE: Couple = { groomEn: "Groom", groomNe: "दुलहा", brideEn: "Bride", brideNe: "दुलही" };
export const COUPLE_EVENT = "bk:couple";

export const LIMITS = {
  maxPhotos: 5,
  /** Browser compresses to < 1 MB; server accepts a little headroom. */
  clientMaxBytes: 1_000_000,
  serverMaxBytes: 1_500_000,
  maxEdgePx: 1600,
  maxNameLength: 40,
} as const;

/** Inlined at build time by Next.js — available in browser and server. */
export const PORTFOLIO_MODE = process.env.NEXT_PUBLIC_PORTFOLIO_MODE === "true";

export const OWNER = {
  name: "Rajan Rimal",
  portfolioUrl: "https://rajanrimal.com.np",
  portfolioLabel: "rajanrimal.com.np",
} as const;

/** 4 (default) … 6 digits. Set NEXT_PUBLIC_PIN_LENGTH=6 and use a 6-digit WEDDING_PIN for stronger protection. */
const rawLen = Number(process.env.NEXT_PUBLIC_PIN_LENGTH ?? 4);
export const PIN_LENGTH = Number.isInteger(rawLen) && rawLen >= 4 && rawLen <= 6 ? rawLen : 4;

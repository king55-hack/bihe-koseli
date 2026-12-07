import "server-only";
import { GENERIC_COUPLE, type Couple } from "./config";

/**
 * The names, read on the server from environment variables. They have no NEXT_PUBLIC_ prefix on purpose,
 * so they are never built into the pages or scripts that anyone can download.
 */
export function couple(): Couple {
  const value = (key: string, fallback: string) => process.env[key]?.trim() || fallback;
  return {
    groomEn: value("GROOM_NAME_EN", GENERIC_COUPLE.groomEn),
    groomNe: value("GROOM_NAME_NE", GENERIC_COUPLE.groomNe),
    brideEn: value("BRIDE_NAME_EN", GENERIC_COUPLE.brideEn),
    brideNe: value("BRIDE_NAME_NE", GENERIC_COUPLE.brideNe),
  };
}

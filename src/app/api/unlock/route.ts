import { NextResponse } from "next/server";
import { PORTFOLIO_MODE } from "@/lib/config";
import { couple } from "@/lib/couple";
import { clientIp, hit, isBlocked, pinIsValid } from "@/lib/security";

export const runtime = "nodejs";
const FAIL_MAX = 10;
const WINDOW = 15 * 60_000;

export async function POST(req: Request) {
  if (PORTFOLIO_MODE) return NextResponse.json({ ok: true, demo: true });

  const key = `pinfail:${clientIp(req)}`;
  if (isBlocked(key, FAIL_MAX, WINDOW)) {
    return NextResponse.json({ ok: false, error: "too_many" }, { status: 429 });
  }
  let pin: unknown;
  try { pin = (await req.json())?.pin; } catch { /* bad body → treated as wrong */ }

  // the names are given out only to someone who has the code
  if (pinIsValid(pin)) return NextResponse.json({ ok: true, couple: couple() });
  hit(key, FAIL_MAX, WINDOW);
  await new Promise((r) => setTimeout(r, 400)); // small delay slows brute force
  return NextResponse.json({ ok: false, error: "wrong_pin" }, { status: 401 });
}

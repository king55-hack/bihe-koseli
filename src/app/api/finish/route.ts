import { NextResponse } from "next/server";
import { PORTFOLIO_MODE } from "@/lib/config";
import { clientIp, hit, isBlocked, pinIsValid } from "@/lib/security";
import { cleanName, UUID_RE } from "@/lib/validate";
import { notifyBatch } from "@/lib/google";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Called once after all photos of a batch are uploaded → sends ONE email. */
export async function POST(req: Request) {
  if (PORTFOLIO_MODE) return NextResponse.json({ ok: true, demo: true });

  const ip = clientIp(req);
  if (!hit(`finish:${ip}`, 40, 10 * 60_000)) return NextResponse.json({ ok: false, error: "slow_down" }, { status: 429 });
  if (isBlocked(`pinfail:${ip}`, 10, 15 * 60_000)) return NextResponse.json({ ok: false, error: "too_many" }, { status: 429 });

  let body: { pin?: unknown; batchId?: unknown; name?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }

  if (!pinIsValid(body.pin)) {
    hit(`pinfail:${ip}`, 10, 15 * 60_000);
    return NextResponse.json({ ok: false, error: "wrong_pin" }, { status: 401 });
  }
  if (typeof body.batchId !== "string" || !UUID_RE.test(body.batchId)) return NextResponse.json({ ok: false }, { status: 400 });

  try {
    await notifyBatch(body.batchId, cleanName(body.name));
    return NextResponse.json({ ok: true });
  } catch (e) {
    // Photos are already safe in Drive; a failed email must not scare the guest.
    console.error("notify failed", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: true, emailed: false });
  }
}

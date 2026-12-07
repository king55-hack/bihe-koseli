import { NextResponse } from "next/server";
import { LIMITS, PORTFOLIO_MODE } from "@/lib/config";
import { clientIp, hit, isBlocked, pinIsValid } from "@/lib/security";
import { cleanName, sanitizeImage, UUID_RE } from "@/lib/validate";
import { saveGuestPhoto } from "@/lib/google";

export const runtime = "nodejs";
export const maxDuration = 30;

const err = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });

/** One photo per request: stays under serverless body limits (~4.5 MB) and gives real progress + retry. */
export async function POST(req: Request) {
  if (PORTFOLIO_MODE) return NextResponse.json({ ok: true, demo: true });

  const ip = clientIp(req);
  if (!hit(`upload:${ip}`, 150, 10 * 60_000)) return err("slow_down", 429);
  if (isBlocked(`pinfail:${ip}`, 10, 15 * 60_000)) return err("too_many", 429);

  const len = Number(req.headers.get("content-length") ?? 0);
  if (!len || len > LIMITS.serverMaxBytes + 50_000) return err("too_big", 413);

  let form: FormData;
  try { form = await req.formData(); } catch { return err("bad_request", 400); }

  if (!pinIsValid(form.get("pin"))) {
    hit(`pinfail:${ip}`, 10, 15 * 60_000);
    return err("wrong_pin", 401);
  }

  const batchId = String(form.get("batchId") ?? "");
  const index = Number(form.get("index"));
  const file = form.get("file");
  if (!UUID_RE.test(batchId) || !Number.isInteger(index) || index < 0 || index >= LIMITS.maxPhotos) return err("bad_request", 400);
  if (!(file instanceof File)) return err("bad_request", 400);

  const jpeg = await sanitizeImage(Buffer.from(await file.arrayBuffer()));
  if (!jpeg) return err("not_a_photo", 415);

  try {
    const r = await saveGuestPhoto({ batchId, guestName: cleanName(form.get("name")), index, jpeg });
    if (!r.ok) return err("full", 409);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("upload failed", e instanceof Error ? e.message : e); // never echo internals to the client
    return err("server", 502);
  }
}

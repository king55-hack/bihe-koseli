import "server-only";
import { Readable } from "node:stream";
import { drive as driveApi } from "@googleapis/drive";
import { gmail as gmailApi } from "@googleapis/gmail";
import { OAuth2Client } from "google-auth-library";
import { APP, LIMITS } from "./config";
import { couple } from "./couple";

/**
 * Auth: OAuth2 refresh token for the wedding Gmail account.
 * (A Service Account cannot own files in a personal Drive — it has 0 bytes of
 *  quota — and cannot send Gmail without Workspace domain-wide delegation.)
 *
 * Scopes:
 *   drive.file  → (default) app only sees files/folders IT created
 *   drive       → needed ONLY if you set DRIVE_FOLDER_ID (a folder you made by hand)
 *   gmail.send  → can send mail, cannot read the inbox
 */
function auth(): OAuth2Client {
  const id = process.env.GOOGLE_CLIENT_ID;
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  const refresh = process.env.GOOGLE_REFRESH_TOKEN;
  if (!id || !secret || !refresh) throw new Error("Google credentials are not configured");
  const client = new OAuth2Client(id, secret);
  client.setCredentials({ refresh_token: refresh });
  return client;
}

const drive = () => driveApi({ version: "v3", auth: auth() });
const gmail = () => gmailApi({ version: "v1", auth: auth() });

const FOLDER_MIME = "application/vnd.google-apps.folder";
const ROOT_NAME = `${APP.nameEn} Photos`;
let rootIdCache: string | null = null;

async function rootFolderId(): Promise<string> {
  if (rootIdCache) return rootIdCache;
  const fixed = process.env.DRIVE_FOLDER_ID;
  if (fixed) {
    if (!/^[A-Za-z0-9_-]{10,}$/.test(fixed)) throw new Error("DRIVE_FOLDER_ID looks invalid");
    return (rootIdCache = fixed);
  }
  const d = drive();
  const found = await d.files.list({
    q: `name='${ROOT_NAME}' and mimeType='${FOLDER_MIME}' and trashed=false`,
    fields: "files(id)",
    pageSize: 1,
  });
  let id = found.data.files?.[0]?.id ?? null;
  if (!id) {
    const created = await d.files.create({
      requestBody: { name: ROOT_NAME, mimeType: FOLDER_MIME },
      fields: "id",
    });
    id = created.data.id ?? null;
  }
  if (!id) throw new Error("Could not create root folder");
  rootIdCache = id;
  return id;
}

/** "2026-12-07 14-30-05" in Nepal time — folder-name safe. */
function stamp(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kathmandu",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).formatToParts(new Date());
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const hh = g("hour") === "24" ? "00" : g("hour");
  return `${g("year")}-${g("month")}-${g("day")} ${hh}-${g("minute")}-${g("second")}`;
}

/** Find (or create) this guest's folder. `batchId` is a validated UUID. */
async function batchFolder(batchId: string, guestName: string) {
  const d = drive();
  const root = await rootFolderId();
  const found = await d.files.list({
    q: `appProperties has { key='batch' and value='${batchId}' } and '${root}' in parents and trashed=false`,
    fields: "files(id,webViewLink,appProperties)",
    pageSize: 1,
  });
  const hit = found.data.files?.[0];
  if (hit?.id) return { id: hit.id, link: hit.webViewLink ?? "", notified: hit.appProperties?.notified === "1" };

  const created = await d.files.create({
    requestBody: {
      name: `${guestName || "Guest"} — ${stamp()}`,
      mimeType: FOLDER_MIME,
      parents: [root],
      appProperties: { batch: batchId },
    },
    fields: "id,webViewLink",
  });
  return { id: created.data.id!, link: created.data.webViewLink ?? "", notified: false };
}

async function countFiles(folderId: string): Promise<number> {
  const r = await drive().files.list({
    q: `'${folderId}' in parents and trashed=false`,
    fields: "files(id)",
    pageSize: 20,
  });
  return r.data.files?.length ?? 0;
}

export async function saveGuestPhoto(opts: {
  batchId: string; guestName: string; index: number; jpeg: Buffer;
}): Promise<{ ok: true } | { ok: false; reason: "full" }> {
  const folder = await batchFolder(opts.batchId, opts.guestName);
  // Server-side cap: never more than 5 photos per guest batch.
  if ((await countFiles(folder.id)) >= LIMITS.maxPhotos) return { ok: false, reason: "full" };
  const rand = Math.random().toString(36).slice(2, 8);
  await drive().files.create({
    requestBody: { name: `photo-${opts.index + 1}-${rand}.jpg`, parents: [folder.id] }, // server-chosen name
    media: { mimeType: "image/jpeg", body: Readable.from(opts.jpeg) },
    fields: "id",
  });
  return { ok: true };
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const b64url = (b: Buffer) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const mimeWord = (s: string) => `=?UTF-8?B?${Buffer.from(s, "utf8").toString("base64")}?=`;

/** Email the wedding Gmail once per batch. Returns false if already sent. */
export async function notifyBatch(batchId: string, guestName: string): Promise<{ sent: boolean; count: number }> {
  const folder = await batchFolder(batchId, guestName);
  if (folder.notified) return { sent: false, count: 0 };
  const count = await countFiles(folder.id);
  if (count === 0) return { sent: false, count: 0 };

  const to = process.env.NOTIFY_EMAIL;
  if (!to || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(to)) throw new Error("NOTIFY_EMAIL missing/invalid");

  const who = guestName || "A guest";
  const names = couple();
  const subject = `📸 ${who} sent ${count} photo${count > 1 ? "s" : ""} — ${APP.nameEn}`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;color:#1F1F1F">
    <h2 style="color:#8B1E3F;margin:0 0 8px">${esc(APP.nameNe)} / ${esc(APP.nameEn)}</h2>
    <p><b>${esc(who)}</b> has gifted <b>${count}</b> photo${count > 1 ? "s" : ""} to ${esc(names.groomEn)} &amp; ${esc(names.brideEn)}. 🎉</p>
    <p><a href="${esc(folder.link)}" style="background:#8B1E3F;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;display:inline-block">Open photos in Google Drive</a></p>
  </div>`;
  const mime = [
    `To: ${to}`,
    `Subject: ${mimeWord(subject)}`, // base64-encoded → no header injection possible
    "MIME-Version: 1.0",
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(html, "utf8").toString("base64"),
  ].join("\r\n");

  await gmail().users.messages.send({ userId: "me", requestBody: { raw: b64url(Buffer.from(mime)) } });
  await drive().files.update({ fileId: folder.id, requestBody: { appProperties: { batch: batchId, notified: "1" } } });
  return { sent: true, count };
}

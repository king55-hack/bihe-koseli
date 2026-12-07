import type { Couple } from "./config";

export class ApiError extends Error {
  constructor(public code: string, public status: number) { super(code); }
}

/** POST one photo with real upload progress (fetch can't report it). */
export function uploadOne(
  form: FormData,
  onProgress: (fraction: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");
    xhr.timeout = 60_000;
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let code = xhr.status === 413 ? "too_big" : "server"; // 413 can also come from the platform (non-JSON)
      try { code = JSON.parse(xhr.responseText).error ?? code; } catch { /* ignore */ }
      reject(new ApiError(code, xhr.status));
    };
    xhr.onerror = () => reject(new ApiError("network", 0));
    xhr.ontimeout = () => reject(new ApiError("network", 0));
    xhr.send(form);
  });
}

export async function postJson(url: string, body: unknown, timeoutMs = 10_000) {
  // A hung request must never leave the screen waiting forever.
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  let r: Response;
  try {
    r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
  let data: { ok?: boolean; error?: string; couple?: Couple } = {};
  try { data = await r.json(); } catch { /* ignore */ }
  return { ok: r.ok && data.ok !== false, status: r.status, error: data.error, couple: data.couple };
}

/**
 * "Unsent photos" safety net.
 * If a guest picks photos but leaves before tapping Send, the already-compressed photos are kept
 * ONLY inside their own phone's browser (IndexedDB) for DRAFT_TTL_HOURS, so they can come back and finish.
 * Nothing here is sent anywhere. It is deleted after a successful send, when the photos are removed, or on expiry.
 */
export const DRAFT_TTL_HOURS = 24;
const TTL_MS = DRAFT_TTL_HOURS * 60 * 60 * 1000;

const DB_NAME = "bihekoseli";
const STORE = "draft";
const KEY = "current";

export type DraftPhoto = { blob: Blob; uploaded: boolean };
export type Draft = { savedAt: number; name: string; batchId: string; photos: DraftPhoto[] };

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("no indexedDB"));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  try {
    const db = await openDb();
    return await new Promise<T | null>((resolve) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null; // private mode / storage full / old browser → feature silently off, app still works
  }
}

export async function saveDraft(d: Omit<Draft, "savedAt">): Promise<void> {
  await run("readwrite", (s) => s.put({ ...d, savedAt: Date.now() } satisfies Draft, KEY));
}

export async function clearDraft(): Promise<void> {
  await run("readwrite", (s) => s.delete(KEY));
}

export async function loadDraft(): Promise<Draft | null> {
  const d = await run<Draft>("readonly", (s) => s.get(KEY) as IDBRequest<Draft>);
  if (!d || !Array.isArray(d.photos)) return null;
  if (Date.now() - d.savedAt > TTL_MS) { await clearDraft(); return null; }
  return d;
}

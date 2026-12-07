"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LIMITS, PORTFOLIO_MODE } from "@/lib/config";
import { compressPhoto } from "@/lib/compress";
import { ApiError, postJson, uploadOne } from "@/lib/uploadClient";
import { Bi } from "./Bi";
import { PinKeypad } from "./PinKeypad";

type Photo = { id: number; url: string; file: File | null; uploaded: boolean };
type Screen = "checking" | "keypad" | "form" | "sending" | "thanks";
type Notice = { ne: string; en: string } | null;

const PIN_KEY = "bk_pin";
let nextId = 1;

const MSG = {
  full: { ne: "५ वटा फोटो पुगिसक्यो! बाँकी छोडियो।", en: "That's 5 photos — the extras were left out." },
  ready: { ne: "बधाई छ! ५ वटा तयार छन्।", en: "Great! 5 photos are ready." },
  notPhoto: { ne: "फोटो मात्र छान्न मिल्छ।", en: "Only photos can be sent." },
  failedPhoto: { ne: "यो फोटो तयार हुन सकेन। अर्को छान्नुहोस्।", en: "This photo couldn't be prepared. Please try another." },
  slow: { ne: "इन्टरनेट सुस्त छ। फेरि थिच्नुहोस् — पठाइसकेका फोटो दोहोरिँदैनन्।", en: "Slow internet. Tap Send again — photos already sent won't repeat." },
  tooMany: { ne: "धेरै प्रयास भयो। केही मिनेट पछि फेरि प्रयास गर्नुहोस्।", en: "Too many tries. Please wait a few minutes." },
  wrong: { ne: "कोड मिलेन। फेरि प्रयास गर्नुहोस्।", en: "That code didn't match. Please try again." },
} satisfies Record<string, { ne: string; en: string }>;

const btn = "block w-full min-h-[72px] rounded-[20px] px-4 py-3 text-center text-[1.2rem] transition active:translate-y-[2px] active:shadow-none";

export function Uploader() {
  const [screen, setScreen] = useState<Screen>("checking");
  const [pin, setPin] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinBusy, setPinBusy] = useState(false);

  const [name, setName] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [busyPrep, setBusyPrep] = useState(0); // photos currently being compressed
  const [notice, setNotice] = useState<Notice>(null);
  const [progress, setProgress] = useState(0);
  const [batchId, setBatchId] = useState<string>("");
  const [thanksName, setThanksName] = useState("");

  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<Photo[]>([]);
  photosRef.current = photos;

  /* ---------- Unlock: portfolio / ?pin= magic link / saved pin / keypad ---------- */
  const tryUnlock = useCallback(async (candidate: string): Promise<boolean> => {
    try {
      const r = await postJson("/api/unlock", { pin: candidate });
      if (r.ok) {
        setPin(candidate);
        sessionStorage.setItem(PIN_KEY, candidate);
        setScreen("form");
        return true;
      }
      setPinError(r.status === 429 ? `${MSG.tooMany.ne} / ${MSG.tooMany.en}` : `${MSG.wrong.ne} / ${MSG.wrong.en}`);
    } catch {
      setPinError("इन्टरनेट जोडिएन / No internet connection");
    }
    return false;
  }, []);

  useEffect(() => {
    setBatchId(crypto.randomUUID());
    if (PORTFOLIO_MODE) { setPin("0000"); setScreen("form"); return; }
    const fromUrl = new URLSearchParams(window.location.search).get("pin");
    const saved = sessionStorage.getItem(PIN_KEY);
    const candidate = fromUrl ?? saved;
    if (fromUrl) window.history.replaceState(null, "", window.location.pathname); // keep the code out of the address bar
    if (candidate && /^\d{4}$/.test(candidate)) {
      tryUnlock(candidate).then((ok) => { if (!ok) { sessionStorage.removeItem(PIN_KEY); setScreen("keypad"); } });
    } else setScreen("keypad");
  }, [tryUnlock]);

  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  async function submitPin(p: string) {
    setPinBusy(true); setPinError(null);
    await tryUnlock(p);
    setPinBusy(false);
  }

  /* ---------- Choose / take photos ---------- */
  async function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    setNotice(null);
    const all = Array.from(list);
    const images = all.filter((f) => f.type.startsWith("image/"));
    const slots = LIMITS.maxPhotos - photosRef.current.length;
    const take = images.slice(0, Math.max(0, slots));

    let note: Notice = null;
    if (images.length > take.length) note = MSG.full;
    else if (images.length < all.length) note = MSG.notPhoto;

    // Show placeholders instantly, compress one by one (gentle on cheap phones).
    for (const f of take) {
      const id = nextId++;
      setBusyPrep((n) => n + 1);
      try {
        const small = await compressPhoto(f);
        setPhotos((cur) => cur.length >= LIMITS.maxPhotos ? cur : [...cur, { id, url: URL.createObjectURL(small), file: small, uploaded: false }]);
      } catch {
        note = MSG.failedPhoto;
      } finally {
        setBusyPrep((n) => n - 1);
      }
    }
    setNotice(note);
    if (galleryRef.current) galleryRef.current.value = "";
    if (cameraRef.current) cameraRef.current.value = "";
  }

  useEffect(() => {
    if (photos.length === LIMITS.maxPhotos && !notice) setNotice(MSG.ready);
  }, [photos.length, notice]);

  function removePhoto(id: number) {
    setPhotos((cur) => {
      const gone = cur.find((p) => p.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return cur.filter((p) => p.id !== id);
    });
    setNotice(null);
  }

  /* ---------- Send ---------- */
  async function send() {
    if (!pin || photos.length === 0 || busyPrep > 0) return;
    setNotice(null); setProgress(0); setScreen("sending");
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (PORTFOLIO_MODE) { // simulate ~2 seconds, touch nothing
      const start = Date.now();
      await new Promise<void>((resolve) => {
        const t = setInterval(() => {
          const f = Math.min(1, (Date.now() - start) / 2000);
          setProgress(f);
          if (f >= 1) { clearInterval(t); resolve(); }
        }, 80);
      });
      return finishUp();
    }

    const total = photos.length;
    try {
      for (let i = 0; i < total; i++) {
        const p = photos[i];
        if (p.uploaded || !p.file) continue;
        let attempt = 0;
        for (;;) {
          try {
            const form = new FormData();
            form.set("pin", pin); form.set("batchId", batchId); form.set("name", name.trim());
            form.set("index", String(i)); form.set("file", p.file);
            await uploadOne(form, (f) => setProgress((i + f) / total));
            break;
          } catch (e) {
            const code = e instanceof ApiError ? e.code : "network";
            if (code === "wrong_pin") { sessionStorage.removeItem(PIN_KEY); setPin(null); setScreen("keypad"); return; }
            if (code === "too_many") throw e;
            if (code === "full") break; // server already has 5 — nothing more to add
            if (++attempt >= 3) throw e;
            await new Promise((r) => setTimeout(r, 800 * attempt)); // gentle retry on bad mobile data
          }
        }
        setPhotos((cur) => cur.map((x) => (x.id === p.id ? { ...x, uploaded: true } : x)));
        setProgress((i + 1) / total);
      }
      await postJson("/api/finish", { pin, batchId, name: name.trim() }); // sends the email
      finishUp();
    } catch (e) {
      setScreen("form");
      setNotice(e instanceof ApiError && e.code === "too_many" ? MSG.tooMany : MSG.slow);
    }
  }

  function finishUp() {
    setThanksName(name.trim());
    setProgress(1);
    setScreen("thanks");
  }

  function sendMore() {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]); setNotice(null); setProgress(0);
    setBatchId(crypto.randomUUID()); // new folder for the next batch
    setScreen("form");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- Render ---------- */
  const full = photos.length >= LIMITS.maxPhotos;
  const left = LIMITS.maxPhotos - photos.length;
  const canSend = photos.length > 0 && busyPrep === 0;
  const stamp = new Date().toLocaleString("en-GB", { timeZone: "Asia/Kathmandu", hour12: false }).replace(/[/:,]/g, "-").replace(" ", "");

  return (
    <>
      {screen === "checking" && (
        <p className="py-16 text-center" role="status"><Bi ne="खुल्दै छ…" en="Opening…" /></p>
      )}

      {screen === "keypad" && <PinKeypad onSubmit={submitPin} error={pinError} busy={pinBusy} />}

      {screen === "form" && (
        <div className="space-y-7">
          {/* Step 1 */}
          <section>
            <StepHead n={1} ne="तपाईंको नाम" en="Your Name" htmlFor="guest-name" />
            <input
              id="guest-name" type="text" autoComplete="name" maxLength={LIMITS.maxNameLength}
              value={name} onChange={(e) => setName(e.target.value)}
              placeholder="जस्तै: राजिव दाइ"
              className="h-16 w-full rounded-2xl border-2 border-gold bg-white px-4 text-[1.1rem] placeholder:text-[#6b6b6b] focus:border-[3px] focus:border-crimson focus:outline-none"
            />
            <p className="mt-2 text-sm text-[#444]">नाम लेख्नु जरुरी छैन। Name is optional (e.g. Rajib Dai).</p>
          </section>

          {/* Step 2 */}
          <section>
            <StepHead n={2} ne="फोटो छान्नुहोस्" en="Choose your photos" />
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => addFiles(e.target.files)} />
            <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />

            <div className="space-y-3">
              <button type="button" disabled={full || busyPrep > 0}
                onClick={() => cameraRef.current?.click()}
                className={`${btn} bg-gold text-ink shadow-[0_4px_0_var(--color-gold-dark)] disabled:bg-[#E4DCCB] disabled:text-[#555] disabled:shadow-none`}>
                <span className="text-3xl leading-none" aria-hidden="true">📸</span>
                <Bi ne="अहिले फोटो खिच्नुहोस्" en="Take a Photo Now" />
              </button>
              <button type="button" disabled={full || busyPrep > 0}
                onClick={() => galleryRef.current?.click()}
                className={`${btn} border-[3px] border-dashed border-gold-dark bg-white text-ink disabled:border-[#CFC6B2] disabled:bg-[#EFE9DB] disabled:text-[#555]`}>
                <span className="text-3xl leading-none" aria-hidden="true">🖼️</span>
                <Bi
                  ne={photos.length ? `ग्यालरीबाट थप्नुहोस् (${left} बाँकी)` : "ग्यालरीबाट ५ वटा सम्म छान्नुहोस्"}
                  en={photos.length ? `Add from Gallery (${left} left)` : "Choose up to 5 from Gallery"}
                />
              </button>
            </div>

            {busyPrep > 0 && (
              <p role="status" className="mt-3 rounded-2xl border-2 border-gold bg-[#FFF3DC] p-3">
                <Bi ne="फोटो तयार हुँदैछ…" en="Getting your photo ready…" />
              </p>
            )}
            {notice && (
              <p role="status" aria-live="polite" className="mt-3 rounded-2xl border-2 border-gold bg-[#FFF3DC] p-3">
                <Bi ne={notice.ne} en={notice.en} />
              </p>
            )}

            <ul className="mt-4 grid gap-4">
              {photos.map((p, i) => (
                <li key={p.id} className="pop relative overflow-hidden rounded-2xl border-2 border-gold bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={`Photo ${i + 1}`} className="block aspect-[4/3] w-full object-cover" />
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-ink/80 px-3 text-sm text-white">{i + 1} / {photos.length}</span>
                  <button type="button" onClick={() => removePhoto(p.id)}
                    aria-label={`हटाउनुहोस् / Remove photo ${i + 1}`}
                    className="absolute right-2.5 top-2.5 flex h-12 min-w-12 items-center gap-1.5 rounded-full border-2 border-white bg-danger px-3 font-bold text-white shadow-lg">
                    <span className="text-2xl leading-none" aria-hidden="true">✕</span>
                    <span>हटाउनुहोस्</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Step 3 */}
          <section>
            <StepHead n={3} ne="पठाउनुहोस्" en="Send" />
            <button type="button" onClick={send} disabled={!canSend}
              className={`${btn} bg-crimson text-white shadow-[0_4px_0_var(--color-crimson-dark)] disabled:bg-[#E4DCCB] disabled:text-[#555] disabled:shadow-none`}>
              <Bi ne="उपहार पठाउनुहोस्" en="Send Photos" />
            </button>
            {photos.length === 0 && (
              <p className="mt-2 text-center text-sm text-[#444]">पहिले फोटो छान्नुहोस्। Choose a photo first.</p>
            )}
          </section>
        </div>
      )}

      {screen === "sending" && (
        <section className="py-8 text-center" role="status" aria-live="polite">
          <div className="text-5xl" aria-hidden="true">🎁</div>
          <Bi ne="पठाउँदै छ…" en="Sending your gift…" className="mt-2 text-xl" />
          <div className="my-4 h-5 overflow-hidden rounded-full border-2 border-gold bg-[#EFE6D3]"
               role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
            <div className="h-full bg-gold transition-[width] duration-200" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <p className="text-2xl font-bold text-crimson">{Math.round(progress * 100)}%</p>
        </section>
      )}

      {screen === "thanks" && (
        <section className="px-2 py-8 text-center" role="status" aria-live="polite">
          <div className="text-7xl leading-tight" aria-hidden="true">🙏</div>
          <h2 className="mt-2 text-[2rem] text-crimson"><Bi ne="धन्यवाद!" en="Thank You!" /></h2>
          <p className="mb-6 mt-2">
            <Bi
              ne={`${thanksName ? thanksName + "जी, " : ""}तपाईंको उपहार दुलहा-दुलहीलाई पुग्यो।`}
              en="Your gift has reached the bride & groom."
            />
          </p>
          {PORTFOLIO_MODE && (
            <p className="mb-6 rounded-2xl border-2 border-dashed border-crimson bg-white p-4 text-left text-[0.9rem]">
              ✅ <b>Sample confirmation</b> — in live mode these photos would be saved to the Drive folder
              “{thanksName || "Guest"} — {stamp}” and an email sent to the couple’s Gmail.
              <br /><i>Nothing was actually uploaded.</i>
            </p>
          )}
          <button type="button" onClick={sendMore}
            className={`${btn} bg-gold text-ink shadow-[0_4px_0_var(--color-gold-dark)]`}>
            <Bi ne="अझ ५ वटा पठाउनुहोस्" en="Send 5 More" />
          </button>
        </section>
      )}
    </>
  );
}

function StepHead({ n, ne, en, htmlFor }: { n: number; ne: string; en: string; htmlFor?: string }) {
  const inner = (
    <>
      <span className="grid h-[38px] w-[38px] flex-none place-items-center rounded-full bg-gold text-[1.1rem] font-bold text-ink">{n}</span>
      <Bi ne={ne} en={en} className="text-[1.1rem] text-crimson" />
    </>
  );
  return htmlFor
    ? <label htmlFor={htmlFor} className="mb-2.5 flex items-center gap-3">{inner}</label>
    : <div className="mb-2.5 flex items-center gap-3">{inner}</div>;
}

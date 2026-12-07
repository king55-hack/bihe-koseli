"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { COUPLE_EVENT, LIMITS, PORTFOLIO_MODE } from "@/lib/config";
import { compressPhoto } from "@/lib/compress";
import { ApiError, postJson, uploadOne } from "@/lib/uploadClient";
import { tabStore, uuid } from "@/lib/safe";
import { Celebration } from "./Celebration";
import { triggerHaptic } from "@/lib/safe";
import { clearDraft, DRAFT_TTL_HOURS, loadDraft, saveDraft } from "@/lib/draft";
import { Bi } from "./Bi";
import { KButton } from "./KButton";
import { StepFlower } from "./StepFlower";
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
  offline: { ne: "इन्टरनेट जोडिएन। जोडिएपछि फेरि थिच्नुहोस्।", en: "No internet. Tap Send again once you're connected." },
  busy: { ne: "सर्भर व्यस्त छ। केही बेरमा फेरि थिच्नुहोस्।", en: "The server is busy. Please tap Send again in a moment." },
  tooBig: { ne: "यो फोटो धेरै ठूलो छ। अर्को फोटो छान्नुहोस्।", en: "That photo is too big. Please choose another." },
  tooMany: { ne: "धेरै प्रयास भयो। केही मिनेट पछि फेरि प्रयास गर्नुहोस्।", en: "Too many tries. Please wait a few minutes." },
  restored: { ne: "फेरि स्वागत छ! तपाईंका फोटो सुरक्षित थिए। पठाउन तयार छन्।", en: "Welcome back! Your photos were saved. Ready to send." },
  wrong: { ne: "कोड मिलेन। फेरि प्रयास गर्नुहोस्।", en: "That code didn't match. Please try again." },
} satisfies Record<string, { ne: string; en: string }>;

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
  const [sendInfo, setSendInfo] = useState({ i: 0, n: 0 });
  const sendingRef = useRef(false); // blocks double-taps on Send
  const [batchId, setBatchId] = useState<string>("");
  const [thanksName, setThanksName] = useState("");

  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<Photo[]>([]);
  photosRef.current = photos;
  const [draftReady, setDraftReady] = useState(false);
  const restoredRef = useRef(false);

  /* ---------- Unsent-photo safety net (see lib/draft.ts) ---------- */
  useEffect(() => {
    if (screen !== "form" || restoredRef.current) return;
    restoredRef.current = true;
    (async () => {
      const d = await loadDraft();
      if (d && d.photos.length > 0) {
        if (d.photos.every((p) => p.uploaded)) {
          // everything was already sent last time; make sure the couple's email went out, then forget it
          if (pin) await postJson("/api/finish", { pin, batchId: d.batchId, name: d.name });
          await clearDraft();
        } else if (photosRef.current.length === 0) {
          const restored: Photo[] = d.photos.slice(0, LIMITS.maxPhotos).map((p) => {
            const f = new File([p.blob], "photo.jpg", { type: "image/jpeg" });
            return { id: nextId++, url: URL.createObjectURL(f), file: f, uploaded: p.uploaded };
          });
          setPhotos(restored);
          setBatchId(d.batchId); // same Drive folder if the guest finishes the send
          setName((n) => n || d.name);
          setNotice(MSG.restored);
        }
      }
      setDraftReady(true);
    })();
  }, [screen, pin]);

  useEffect(() => {
    if (!draftReady || (screen !== "form" && screen !== "sending")) return;
    const t = setTimeout(() => {
      const ready = photos.filter((p) => p.file);
      if (ready.length === 0) { clearDraft(); return; }
      saveDraft({ name, batchId, photos: ready.map((p) => ({ blob: p.file as Blob, uploaded: p.uploaded })) });
    }, 400);
    return () => clearTimeout(t);
  }, [photos, name, batchId, screen, draftReady]);

  /* ---------- Unlock: portfolio / ?pin= magic link / saved pin / keypad ---------- */
  const tryUnlock = useCallback(async (candidate: string): Promise<boolean> => {
    try {
      const r = await postJson("/api/unlock", { pin: candidate });
      if (r.ok) {
        if (r.couple) window.dispatchEvent(new CustomEvent(COUPLE_EVENT, { detail: r.couple }));
        setPin(candidate);
        tabStore.set(PIN_KEY, candidate);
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
    setBatchId(uuid());
    // Watchdog: whatever goes wrong below (slow network, odd browser), never sit on "Opening…" — show the keypad.
    const watchdog = setTimeout(() => setScreen((s) => (s === "checking" ? "keypad" : s)), 5000);
    try {
      if (PORTFOLIO_MODE) { setPin("0000"); setScreen("form"); return () => clearTimeout(watchdog); }
      const fromUrl = new URLSearchParams(window.location.search).get("pin");
      const saved = tabStore.get(PIN_KEY);
      const candidate = fromUrl ?? saved;
      if (fromUrl) { try { window.history.replaceState(null, "", window.location.pathname); } catch { /* ignore */ } } // keep the code out of the address bar
      if (candidate && /^\d{4,6}$/.test(candidate)) {
        tryUnlock(candidate).then((ok) => { if (!ok) { tabStore.remove(PIN_KEY); setScreen("keypad"); } });
      } else setScreen("keypad");
    } catch {
      setScreen("keypad");
    }
    return () => clearTimeout(watchdog);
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
    if (take.length > 0) triggerHaptic(40);
    setNotice(note);
    if (galleryRef.current) galleryRef.current.value = "";
    if (cameraRef.current) cameraRef.current.value = "";
  }

  useEffect(() => {
    if (photos.length === LIMITS.maxPhotos && !notice) setNotice(MSG.ready);
  }, [photos.length, notice]);

  function removePhoto(id: number) {
    triggerHaptic(40);
    setPhotos((cur) => {
      const gone = cur.find((p) => p.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return cur.filter((p) => p.id !== id);
    });
    setNotice(null);
  }

  /* ---------- Send ---------- */
  function noticeFor(e: unknown, sent: number): Notice {
    const code = e instanceof ApiError ? e.code : "network";
    const base =
      code === "network" ? MSG.offline :
      code === "too_many" || code === "slow_down" ? MSG.tooMany :
      code === "too_big" ? MSG.tooBig :
      code === "not_a_photo" ? MSG.notPhoto : MSG.busy;
    return sent > 0
      ? { ne: `${sent} वटा पठाइयो। ${base.ne}`, en: `${sent} sent. ${base.en}` }
      : base;
  }

  async function send() {
    if (sendingRef.current) return; // ignore double taps
    const todo = photos.filter((p) => !p.uploaded && p.file);
    if (!pin || todo.length === 0 || busyPrep > 0) return;
    sendingRef.current = true;
    setNotice(null); setProgress(0); setSendInfo({ i: 1, n: todo.length }); setScreen("sending");
    let sent = 0;

    try {
      if (PORTFOLIO_MODE) { // simulate ~2 seconds, touch nothing
        const start = Date.now();
        await new Promise<void>((resolve) => {
          const t = setInterval(() => {
            const f = Math.min(1, (Date.now() - start) / 2000);
            setProgress(f);
            setSendInfo({ i: Math.min(todo.length, Math.floor(f * todo.length) + 1), n: todo.length });
            if (f >= 1) { clearInterval(t); resolve(); }
          }, 80);
        });
        return finishUp();
      }

      for (let k = 0; k < todo.length; k++) {
        const p = todo[k];
        setSendInfo({ i: k + 1, n: todo.length });
        let attempt = 0;
        for (;;) {
          try {
            const form = new FormData();
            form.set("pin", pin); form.set("batchId", batchId); form.set("name", name.trim());
            form.set("index", String(photos.indexOf(p))); form.set("file", p.file as File);
            await uploadOne(form, (f) => setProgress((k + f) / todo.length));
            break;
          } catch (e) {
            const code = e instanceof ApiError ? e.code : "network";
            if (code === "wrong_pin") { tabStore.remove(PIN_KEY); setPin(null); setScreen("keypad"); return; }
            if (code === "full") break; // server already has 5 — nothing more to add
            if (code === "not_a_photo" || code === "too_big") { removePhoto(p.id); throw e; } // this photo can never succeed
            if (code === "too_many" || ++attempt >= 3) throw e;
            await new Promise((r) => setTimeout(r, 800 * attempt)); // gentle retry on bad mobile data
          }
        }
        sent++;
        setPhotos((cur) => cur.map((x) => (x.id === p.id ? { ...x, uploaded: true } : x)));
        setProgress((k + 1) / todo.length);
      }
      await postJson("/api/finish", { pin, batchId, name: name.trim() }); // sends the email
      finishUp();
    } catch (e) {
      setScreen("form"); // photos stay; only the unsent ones are retried next time
      setNotice(noticeFor(e, sent));
    } finally {
      sendingRef.current = false;
    }
  }

  function finishUp() {
    clearDraft(); // sent successfully → nothing to keep on this phone
    setThanksName(name.trim());
    setProgress(1);
    triggerHaptic([80, 60, 120]);
    setScreen("thanks");
  }

  function sendMore() {
    clearDraft();
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]); setNotice(null); setProgress(0);
    setBatchId(uuid()); // new folder for the next batch
    setScreen("form");
    setTimeout(() => document.querySelector(".invite-card")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  // Header + logo are tall on a phone: bring the progress bar / Thank-You panel to the middle of the screen.
  useEffect(() => {
    if (screen === "sending" || screen === "thanks") {
      setTimeout(() => document.getElementById("status-panel")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
    }
  }, [screen]);

  /* ---------- Render ---------- */
  const full = photos.length >= LIMITS.maxPhotos;
  const left = LIMITS.maxPhotos - photos.length;
  const remaining = photos.filter((p) => !p.uploaded).length;
  const anySent = photos.some((p) => p.uploaded);
  const canSend = remaining > 0 && busyPrep === 0;
  const sendLabel = anySent
    ? <Bi ne="बाँकी फोटो पठाउनुहोस्" en="Send the remaining photos" />
    : <Bi ne="उपहार पठाउनुहोस्" en="Send Photos" />;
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

            <div className="space-y-4">
              <KButton variant="gold" icon="📸" disabled={full || busyPrep > 0} onClick={() => cameraRef.current?.click()}>
                <Bi ne="अहिले फोटो खिच्नुहोस्" en="Take a Photo Now" />
              </KButton>
              <KButton variant="cream" icon={<img src="/icons/gallery.png" alt="" width={36} height={36} className="icon-blend" />} disabled={full || busyPrep > 0} onClick={() => galleryRef.current?.click()}>
                <Bi
                  ne={photos.length ? `ग्यालरीबाट थप्नुहोस् (${toNe(left)} बाँकी)` : "ग्यालरीबाट ५ वटा सम्म छान्नुहोस्"}
                  en={photos.length ? `Add from Gallery (${left} left)` : "Choose up to 5 from Gallery"}
                />
              </KButton>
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

            {photos.length > 0 && (
              <div className="mt-5">
                <KButton variant="crimson" icon="🎁" disabled={!canSend} onClick={send}>{sendLabel}</KButton>
                <p className="mt-3 text-center text-sm text-[#444]">
                  💾 फोटो तपाईंको फोनमै {toNe(DRAFT_TTL_HOURS)} घण्टा सुरक्षित रहन्छ। Photos stay saved on this phone for {DRAFT_TTL_HOURS} hours.
                </p>
              </div>
            )}

            <ul className="mt-5 grid gap-4">
              {photos.map((p, i) => (
                <li key={p.id} className="pop frame relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={`Photo ${i + 1}`} className="block aspect-[4/3] w-full object-cover" />
                  <span className="absolute bottom-4 left-4 rounded-full bg-ink/80 px-3 text-sm text-white">{i + 1} / {photos.length}</span>
                  {p.uploaded ? (
                    <span className="absolute right-4 top-4 flex h-12 items-center gap-1.5 rounded-full border-2 border-white bg-[#2E7D32] px-3 font-bold text-white shadow-lg">
                      <span aria-hidden="true">✓</span><span>पठाइयो / Sent</span>
                    </span>
                  ) : (
                    <button type="button" onClick={() => removePhoto(p.id)}
                      aria-label={`हटाउनुहोस् / Remove photo ${i + 1}`}
                      className="absolute right-4 top-4 flex h-12 min-w-12 items-center gap-1.5 rounded-full border-2 border-white bg-danger px-3 font-bold text-white shadow-lg">
                      <span className="text-2xl leading-none" aria-hidden="true">✕</span>
                      <span>हटाउनुहोस्</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {/* Step 3 */}
          <section>
            <StepHead n={3} ne="पठाउनुहोस्" en="Send" />
            <KButton variant="crimson" icon="🎁" disabled={!canSend} onClick={send}>{sendLabel}</KButton>
            {photos.length === 0 && (
              <p className="mt-2 text-center text-sm text-[#444]">पहिले फोटो छान्नुहोस्। Choose a photo first.</p>
            )}
          </section>
        </div>
      )}

      {screen === "sending" && (
        <section id="status-panel" className="py-8 text-center" role="status" aria-live="polite">
          <div className="text-5xl" aria-hidden="true">🎁</div>
          <Bi ne={`फोटो ${sendInfo.i} / ${sendInfo.n} पठाउँदै छ…`} en={`Sending photo ${sendInfo.i} of ${sendInfo.n}…`} className="mt-2 text-xl" />
          <div className="my-4 h-5 overflow-hidden rounded-full border-2 border-gold bg-[#EFE6D3]"
               role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
            <div className="h-full bg-gold transition-[width] duration-200" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <p className="text-2xl font-bold text-crimson">{Math.round(progress * 100)}%</p>
        </section>
      )}

      {screen === "thanks" && (
        <section id="status-panel" className="px-2 py-8 text-center" role="status" aria-live="polite">
          <Celebration />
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
          <KButton variant="gold" icon="📸" onClick={sendMore}>
            <Bi ne="अझ ५ वटा पठाउनुहोस्" en="Send 5 More" />
          </KButton>
        </section>
      )}
    </>
  );
}

const toNe = (n: number) => String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]);

function StepHead({ n, ne, en, htmlFor }: { n: number; ne: string; en: string; htmlFor?: string }) {
  const inner = (
    <>
      <StepFlower n={n} />
      <Bi ne={ne} en={en} className="text-[1.1rem] text-crimson" />
    </>
  );
  return htmlFor
    ? <label htmlFor={htmlFor} className="mb-2.5 flex items-center gap-3">{inner}</label>
    : <div className="mb-2.5 flex items-center gap-3">{inner}</div>;
}

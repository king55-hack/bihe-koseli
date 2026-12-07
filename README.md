# BiheKoseli (बिहे कोसेली) 💐
Wedding photo gifting for **Rajan & Puja** — guests scan a QR, take/choose up to 5 photos, tap **Send**.
Photos land in a private Google Drive folder (one folder per guest) and you get an email.

Built with Next.js (App Router) + Tailwind CSS. No guest login. Designed for elders: see [`DESIGN.md`](./DESIGN.md).

---

## 1. Run it on your computer

```bash
npm install
cp .env.example .env.local      # Windows: copy .env.example .env.local
npm run dev                     # open http://localhost:3000
```

**Just want to look around first?** In `.env.local` set `NEXT_PUBLIC_PORTFOLIO_MODE=true` → no Google setup needed.

| Page | What it is |
|---|---|
| `/` | The guest page. `/?pin=4827` = magic link (no typing). Plain `/` = 4-digit keypad. |
| `/qr-poster?key=YOUR_POSTER_KEY` | Printable A4 QR poster |

## 2. Environment variables (`.env.local`)

| Name | What to put |
|---|---|
| `WEDDING_PIN` | Any 4 digits. It is inside the QR link and is checked **on the server**. |
| `POSTER_KEY` | Long random text. Protects `/qr-poster` (because the QR contains the PIN). Make one: `openssl rand -hex 16` |
| `NEXT_PUBLIC_SITE_URL` | Your public site address, e.g. `https://bihekoseli.vercel.app` (goes inside the QR). |
| `NEXT_PUBLIC_PIN_LENGTH` | *(optional)* `4` (default) to `6`. For a stronger code set `6` **and** put a 6-digit `WEDDING_PIN`, then redeploy and reprint the poster. |
| `NEXT_PUBLIC_PORTFOLIO_MODE` | `true` = demo (badge, auto-unlock, fake 2-second upload, **never** touches Google). `false` = real. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REFRESH_TOKEN` | From step 3 below. |
| `DRIVE_FOLDER_ID` | *(optional)* ID of a Drive folder you created, e.g. `15XfzOsR…` (the end of `drive.google.com/drive/folders/<ID>`). Needs the `drive` scope (see step 5). Blank = app auto-creates “BiheKoseli Photos”. |
| `NOTIFY_EMAIL` | Inbox that gets "a guest sent photos" emails. |

> `NEXT_PUBLIC_*` values are baked in at **build** time → after changing one, rebuild/redeploy.

## 3. Google setup (free, ~15 minutes, no coding)

### Why not a "Service Account"?
A Service Account is a robot user with **no Drive storage** of its own — uploading into a normal Gmail Drive fails with
*"Service Accounts do not have storage quota"*, and it cannot send Gmail unless you pay for Google Workspace.
So we use the **same free Google Cloud project**, but authorise it **once as your wedding Gmail** (an *OAuth refresh token*).
It only gets two narrow permissions: create **its own** files in Drive (`drive.file`) and **send** email (`gmail.send`) — it cannot read your inbox or your other Drive files.

### Steps
Use a **dedicated wedding Gmail account** (e.g. `rajanpuja.wedding@gmail.com`) for everything below.

1. **Create a project** — go to <https://console.cloud.google.com> → project picker (top bar) → **New project** → name it `BiheKoseli` → **Create**.
2. **Turn on two APIs** — menu **APIs & Services → Library** → search **Google Drive API** → **Enable**. Repeat for **Gmail API**.
3. **Consent screen** — **APIs & Services → OAuth consent screen** (or "Google Auth Platform") → **Get started**:
   - App name `BiheKoseli`, support email = your wedding Gmail, Audience = **External**, contact email = same.
   - **Data access / Scopes → Add**: `…/auth/drive` (or `drive.file` if you won’t set `DRIVE_FOLDER_ID`) and `…/auth/gmail.send`.
   - **Audience → Test users → Add** your wedding Gmail.
   - ⚠️ **Click "Publish app" → "In production".** If you leave it in *Testing*, Google **expires the token after 7 days** and uploads would silently stop mid-wedding. "Unverified app" is fine — only you use it.
4. **Create keys** — **APIs & Services → Credentials → Create credentials → OAuth client ID** → type **Web application** →
   under *Authorized redirect URIs* add exactly `https://developers.google.com/oauthplayground` → **Create**.
   Copy the **Client ID** and **Client secret** → these are `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
5. **Get the refresh token** — open <https://developers.google.com/oauthplayground>:
   1. Click the ⚙️ gear (top right) → tick **Use your own OAuth credentials** → paste Client ID + secret.
   2. In the left box ("Input your own scopes") paste: `https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/gmail.send` (if you use `DRIVE_FOLDER_ID`) — or, with no folder ID, the narrower `…/auth/drive.file` instead of `…/auth/drive` → **Authorize APIs**.
   3. Sign in as the **wedding Gmail**. You'll see *"Google hasn't verified this app"* → **Advanced → Go to BiheKoseli (unsafe)** (it's your own app) → **Allow**.
   4. Click **Exchange authorization code for tokens** → copy the **Refresh token** → this is `GOOGLE_REFRESH_TOKEN`.
6. Put all three in `.env.local`, set `NEXT_PUBLIC_PORTFOLIO_MODE=false`, run `npm run dev`, and send a test photo from your phone/PC.
   On first upload the app creates a Drive folder **“BiheKoseli Photos”**; each guest gets a sub-folder like **`Rajib Dai — 2026-12-07 14-30-05`**, and one email arrives per guest batch.

> 🔐 Treat the three Google values like passwords. Never commit them. To cut access any time: <https://myaccount.google.com/permissions> → BiheKoseli → *Remove access*.

## 4. Deploy (Vercel, free)
1. Push this folder to a **private** GitHub repo (`.env*` files are git-ignored).
2. <https://vercel.com> → **Add New → Project** → import the repo.
3. **Settings → Environment Variables** → add everything from step 2 → **Deploy**.
4. Open `https://your-site/qr-poster?key=YOUR_POSTER_KEY` → **Print** (A4, margins *None*, *Background graphics* ON).
5. **Scan the printed poster with an old phone before the wedding.** Test with 5 big photos on slow 4G.

### Two deployments (recommended)
- **Live wedding** — `NEXT_PUBLIC_PORTFOLIO_MODE=false`, real Google keys.
- **Portfolio** — a second Vercel project from the same repo with `NEXT_PUBLIC_PORTFOLIO_MODE=true` and **no Google variables at all**. Recruiters can test everything; there is nothing to abuse. In this mode the API routes also refuse to touch Google, even if someone calls them directly.

## 5. How it works (and how safe it is)

```
Phone ──(compress to ≤1600px, <1MB; EXIF/GPS dropped)──▶ POST /api/upload  (ONE photo per request)
                                                          ├─ rate limit per IP
                                                          ├─ PIN checked (constant-time)
                                                          ├─ real file type sniffed from bytes
                                                          ├─ decoded + re-encoded with sharp (strips metadata / smuggled data)
                                                          └─ saved to Drive under a server-chosen filename
Phone ──▶ POST /api/finish ──▶ ONE email per batch (Gmail API)
```

| Risk | Defence |
|---|---|
| Stranger uploads junk / fills your Drive | PIN required **server-side** for every request; max 5 files per batch enforced on the server; ≤1.5 MB each; per-IP rate limits |
| Guessing the 4-digit PIN | 10 wrong tries / 15 min per IP → HTTP 429; small delay on each failure; constant-time compare |
| Malware / PHP / script renamed `.jpg` | Magic-byte check + full image decode + re-encode; filenames are random, never the user's |
| Guest name used for attacks (HTML/email/Drive) | Name is whitelisted to letters/numbers/space; HTML-escaped in email; email subject is base64-encoded (no header injection) |
| Photo location leaks (GPS) | Stripped in browser **and** again on server |
| PIN leaking via the address bar or links | Removed from the URL after unlock; `Referrer-Policy: no-referrer` |
| Someone opening the poster page to read the PIN | `/qr-poster` returns 404 without `POSTER_KEY` |
| Search engines indexing the site | `robots.txt` blocks everything except `/privacy`; pages also send `noindex` |
| Script injection / clickjacking | Content-Security-Policy (own origin only; the image-compression worker is self-hosted, no CDN), `X-Frame-Options: DENY`, HSTS, `nosniff`; `/api/*` is `Cache-Control: no-store` |
| Email spam to you | One email per batch (flagged on the Drive folder); finish endpoint is rate-limited |
| Stolen Google token | Dedicated account + minimal scopes (`drive.file` by default; `drive` only with `DRIVE_FOLDER_ID`, so keep that Gmail wedding-only); revoke any time |

**Honest limits:** a 4-digit PIN is *convenience*, not strong security — anyone who photographs the poster can upload, and the in-memory rate limiter is per server instance (a determined attacker on Vercel could spread guesses). For a stronger guarantee, move the counters to Upstash Redis / Vercel KV and use a 6-digit PIN. For a family wedding this is a sensible trade-off; the worst case is some junk photos in a Drive folder, never access to your account or files.

CSP note: Next.js needs inline scripts for hydration, so `script-src` includes `'unsafe-inline'` (a nonce-based policy would make every page dynamic). Everything else is locked to our own origin.

Check headers yourself: `curl -sI https://your-site/ | grep -iE "referrer|frame|nosniff"`

## Project map
```
src/app/page.tsx              banner + <Uploader/>
src/components/Uploader.tsx   the whole guest flow (unlock → name → photos → send → thanks)
src/components/PinKeypad.tsx  4-digit keypad
src/app/api/{unlock,upload,finish}/route.ts
src/lib/google.ts             Drive + Gmail
src/lib/validate.ts           image sniffing/re-encoding, name cleaning
src/lib/security.ts           PIN compare, rate limit
src/app/qr-poster/page.tsx    printable A4 poster
```

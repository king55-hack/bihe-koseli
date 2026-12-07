# DESIGN.md — Wedding Photo Gift (विवाह उपहार)

**One rule above all:** a 75-year-old relative with a phone and no instructions must be able to send photos in under 30 seconds without asking anyone for help.

If a design choice adds a decision, a word, or a tap — remove it.

---

## 1. Aesthetic — Warm Nepali Wedding

| Role            | Name           | Hex       | Use                                              |
|-----------------|----------------|-----------|--------------------------------------------------|
| Primary         | Deep Crimson   | `#8B1E3F` | Banner, Send button, headings, "Step" badges     |
| Accent          | Marigold Gold  | `#E09F3E` | Select-photos button, borders, progress, sparkles |
| Background      | Soft Cream     | `#FFFDF9` | Page background, cards                           |
| Text            | Near Black     | `#1F1F1F` | All body text and labels                         |
| Danger (remove) | Signal Red     | `#C62828` | The "X" remove button only                       |
| Success         | Leaf Green     | `#2E7D32` | Tiny "✓ ready" cues only                         |

### Contrast (WCAG)
- `#1F1F1F` on `#FFFDF9` ≈ 16:1 (AAA)
- White on `#8B1E3F` ≈ 9:1 (AAA) → crimson buttons use **white** text
- `#1F1F1F` on `#E09F3E` ≈ 8:1 (AAA) → gold buttons use **dark** text, never white
- Never put white text on gold (≈ 2.3:1, fails).

### Mood
Marigold-garland border strip at the top, soft rounded corners (16–20px), subtle warmth. Festive, not busy. No gradients behind text, no animation that loops forever.

---

## 2. Typography

- **Font stack:** `'Noto Sans Devanagari', 'Noto Sans', system-ui, sans-serif`
- **Base size:** `18px` (never smaller for anything the user must read)
- Scale: body 18px · labels 20px · buttons 22px · thank-you headline 32px · banner names 28px
- Line-height 1.5; Nepali text needs the room (matras above/below).
- **Bilingual pattern:** Nepali first (larger, bold), English second (smaller, regular), stacked on two lines — never side by side, never separated by a slash on buttons.
- Devanagari must be loaded explicitly (don't rely on device fonts — older Android phones render it badly).

---

## 3. Simplicity Rules (non-negotiable)

1. **Single screen.** No menus, tabs, navigation, hamburger, or scrolling pages-within-pages. Steps are stacked top to bottom; the result screen replaces the form in place.
2. **Zero login / signup.** No accounts, no email, no OTP.
3. **Magic QR link.** The QR on the table opens a link carrying a secret token (`?k=…`). Token present → PIN field is **never shown**. Token missing → show one PIN box with a plain explanation.
4. **Giant thumb-friendly buttons.** Minimum **56px** tall (we use 72px for the two main buttons), full width, ≥12px gap between tappable things.
5. **Bilingual label on every button and field** — Nepali + English, always both.
6. **One primary action per moment.** Step 2 is gold; Step 3 is crimson. Only one is visually dominant at a time (Send is disabled/muted until ≥1 photo is chosen).
7. **Name is optional.** Friendly placeholder, no red asterisks, no validation errors.
8. **Mistakes are cheap.** Every chosen photo is a large card with a big red **X** (≥44×44px tap target, in the corner, labelled `हटाउनुहोस् / Remove`). No confirm dialogs.
9. **Friendly feedback, never scary errors.** Say what to do, not what went wrong:
   - ✗ "Error: max file count exceeded"
   - ✓ "५ वटा फोटो पुगिसक्यो! / That's 5 photos — you're all set!"
10. **Progress is visible.** Smooth bar + plain words ("पठाउँदै छ… / Sending…"). Never a spinner alone.
11. **Joyful finish.** Thank-you screen with a big 🙏 and a "Send 5 More / अझ ५ वटा पठाउनुहोस्" button so family can keep going.
12. **No jargon.** Not "upload", "file", "browser", "submit". Say "photos", "send".

---

## 4. Flow

```
[Banner: couple names + welcome]
[Step 1] Your Name (optional)          ← + PIN box only if no magic link
[Step 2] 📸 Tap to Select up to 5 Photos → large cards with red X
[Step 3] Send Photos  → progress bar → 🙏 Thank You! → [Send 5 More]
```

## 5. Components

| Component        | Spec                                                                           |
|------------------|--------------------------------------------------------------------------------|
| Banner           | Crimson, cream text, gold garland strip, couple names 28px                     |
| Step badge       | Gold circle with number, dark text                                             |
| Text input       | 64px tall, 2px gold border → 3px crimson on focus, 20px text                   |
| Select button    | Gold, dark text, 88px+ dashed-look dropzone, 📸 icon                           |
| Photo card       | Full-width, 4:3 crop, 16px radius, red X top-right (48px)                      |
| Send button      | Crimson, white text, 72px, full width, disabled until ≥1 photo                 |
| Progress bar     | 20px tall, gold fill on cream track, percentage shown in text                  |
| Thank-you        | Big 🙏, Nepali headline, English line, "Send 5 More" gold button               |

## 6. Accessibility

- Real `<button>`/`<label>`/`<input>` elements; visible `:focus-visible` ring (3px crimson + gold offset).
- `aria-live="polite"` on progress and friendly messages.
- Respect `prefers-reduced-motion`.
- `lang="ne"` on Nepali text, `lang="en"` on English.
- Do not rely on colour alone (X has an icon + word).
- Viewport: no `user-scalable=no` (elders pinch-zoom).

## 7. Safety Notes (for the build phase)

The UI stays simple; the safety lives behind it. When we write the app code:

- Magic-link token and PIN are **checked on the server**, never trusted from the client.
- Client-side "max 5 / images only" is a **courtesy**; the server must re-enforce count, size, and **real file type by content (magic bytes)**, not by extension or `Content-Type`.
- Re-encode images server-side (strips EXIF GPS and any embedded payloads), random filenames, store outside web root / in a private bucket.
- Rate-limit per IP + per token; cap total size per request.
- Display names are user input → always escape on output (stored XSS).

import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { APP, PORTFOLIO_MODE } from "@/lib/config";
import { couple } from "@/lib/couple";
import { safeEqual } from "@/lib/security";
import { PrintButton } from "@/components/PrintButton";
import { Flower, Marigold } from "@/components/ornaments";

export const metadata: Metadata = { title: `${APP.nameEn} — QR Poster`, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Hanging marigold garland ("toran") across the top, with tassels. Units = mm. */
function Toran() {
  const W = 186, H = 36, segs = 3, w = W / segs, droop = 12;
  const pt = (i: number, t: number): [number, number] => {
    const x0 = i * w, x1 = x0 + w / 2, x2 = x0 + w, y0 = 3, y1 = 3 + 2 * droop, y2 = 3, u = 1 - t;
    return [u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2];
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: `${W}mm`, height: `${H}mm` }} aria-hidden="true">
      {Array.from({ length: segs }).map((_, i) => (
        <g key={i}>
          <path d={`M ${i * w} 3 Q ${i * w + w / 2} ${3 + 2 * droop} ${(i + 1) * w} 3`} stroke="#8A5A0F" strokeWidth="0.5" fill="none" />
          {Array.from({ length: 9 }).map((_, k) => {
            const [x, y] = pt(i, (k + 0.5) / 9);
            return <Flower key={k} cx={x} cy={y} r={k % 2 ? 3.1 : 3.6} a={k % 2 ? "#E09F3E" : "#F0B14F"} b={k % 2 ? "#F0B14F" : "#E09F3E"} />;
          })}
        </g>
      ))}
      {Array.from({ length: segs - 1 }).map((_, j) => j + 1).map((i) => (
        <g key={i}>
          <line x1={i * w} y1="3" x2={i * w} y2="19" stroke="#8A5A0F" strokeWidth="0.5" />
          <Flower cx={i * w} cy={22} r={4.4} petals={10} />
          <path d={`M ${i * w - 2} 27 L ${i * w} 33 L ${i * w + 2} 27 Z`} fill="#8B1E3F" />
        </g>
      ))}
    </svg>
  );
}

function StepFlowerPrint({ n }: { n: string }) {
  return (
    <span className="relative mx-auto grid h-[13mm] w-[13mm] place-items-center">
      <svg viewBox="-50 -50 100 100" className="absolute inset-0 h-full w-full">
        {Array.from({ length: 10 }).map((_, i) => (
          <ellipse key={i} cx="0" cy="-33" rx="12" ry="17" fill={i % 2 ? "#E09F3E" : "#F0B14F"} transform={`rotate(${i * 36})`} />
        ))}
        <circle r="27" fill="#E09F3E" />
      </svg>
      <span className="relative text-[13pt] font-bold text-ink">{n}</span>
    </span>
  );
}

export default async function QrPoster({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const { key } = await searchParams;

  // The QR contains the secret PIN, so this page is NOT public.
  // Real mode: needs ?key=POSTER_KEY. Portfolio mode: shows a harmless demo.
  const posterKey = process.env.POSTER_KEY;
  if (!PORTFOLIO_MODE && !(posterKey && typeof key === "string" && safeEqual(key, posterKey))) notFound();

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = (process.env.NEXT_PUBLIC_SITE_URL || `${proto}://${host}`).replace(/\/$/, "");

  const pin = PORTFOLIO_MODE ? "0000" : process.env.WEDDING_PIN;
  if (!pin || !/^\d{4,6}$/.test(pin)) {
    return <main className="p-8 text-xl">WEDDING_PIN must be 4–6 digits in the environment variables</main>;
  }
  const link = `${base}/?pin=${pin}`;
  const names = couple(); // this page is behind POSTER_KEY, so the printed poster can carry the names

  // Vector SVG → razor sharp at any print size. Error-correction H survives smudges/folds.
  const svg = await QRCode.toString(link, { type: "svg", errorCorrectionLevel: "H", margin: 2, color: { dark: "#1F1F1F", light: "#FFFFFF" } });
  const qrSrc = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

  const displayHost = new URL(base).host;

  return (
    <>
      <style>{`
        @page { size: A4; margin: 0; }
        @media print { .no-print { display: none !important; } body { background: #fff !important; } .sheet { box-shadow: none !important; margin: 0 !important; } }
        .sheet { print-color-adjust: exact; -webkit-print-color-adjust: exact;
          background-color: #FFFDF9;
          background-image: radial-gradient(circle at center, rgba(224,159,62,.20) 0.55mm, transparent 0.65mm);
          background-size: 7mm 7mm; }
      `}</style>

      <div className="no-print flex flex-col items-center gap-3 p-5 text-center">
        {PORTFOLIO_MODE && <p className="rounded-full bg-ink px-4 py-1 text-sm font-semibold text-gold">✨ Portfolio Demo Mode — sample poster</p>}
        <PrintButton />
        <p className="max-w-md text-sm text-[#444]">Tip: in the print dialog choose <b>A4</b>, margins <b>None</b>, and turn <b>Background graphics</b> ON.</p>
      </div>

      <div className="sheet relative mx-auto my-4 h-[297mm] w-[210mm] overflow-hidden shadow-2xl">
        {/* frame: crimson band, fine gold line, marigold corners */}
        <div className="absolute inset-[6mm] border-[3.5mm] border-crimson" />
        <div className="absolute inset-[11.5mm] border-[0.5mm] border-gold" />
        <div className="absolute inset-[13.5mm] border-[0.25mm] border-gold-deep opacity-60" />
        {[["left-[1mm] top-[1mm]"], ["right-[1mm] top-[1mm]"], ["left-[1mm] bottom-[1mm]"], ["right-[1mm] bottom-[1mm]"]].map(([pos]) => (
          <div key={pos} className={`absolute ${pos}`}><Marigold size={96} /></div>
        ))}
        <div className="absolute left-[12mm] top-[14mm]"><Toran /></div>
        <div className="garland absolute bottom-[15mm] left-[26mm] right-[26mm] !h-[4mm]" />

        <div className="absolute inset-x-[24mm] bottom-[22mm] top-[47mm] flex flex-col items-center justify-between text-center">
          {/* brand + couple */}
          <div>
            <p className="text-[30pt] font-bold leading-none text-crimson">{APP.nameNe}</p>
            <p className="mt-[1.5mm] text-[13pt] font-semibold uppercase tracking-[0.35em] text-gold-deep">{APP.nameEn}</p>
            <div className="mx-auto my-[3mm] flex items-center justify-center gap-[3mm]" aria-hidden="true">
              <span className="h-[0.4mm] w-[26mm] bg-gold" /><span className="h-[2.5mm] w-[2.5mm] rotate-45 bg-crimson" /><span className="h-[0.4mm] w-[26mm] bg-gold" />
            </div>
            <h1 className="text-[34pt] font-bold leading-tight text-crimson">
              {names.groomNe} <span className="text-gold">♥</span> {names.brideNe}
            </h1>
            <p className="text-[14pt] text-ink">{names.groomEn} &amp; {names.brideEn}</p>
          </div>

          {/* QR in a temple-arch frame */}
          <div className="bg-crimson p-[2.2mm]" style={{ borderRadius: "42mm 42mm 5mm 5mm" }}>
            <div className="border-[0.6mm] border-gold bg-cream px-[8mm] pb-[7mm] pt-[19mm]" style={{ borderRadius: "40mm 40mm 3.5mm 3.5mm" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrSrc} alt="QR code — scan to share photos" className="mx-auto block h-[74mm] w-[74mm] bg-white" />
            </div>
          </div>

          {/* right under the QR: what to do if it will not open */}
          <div className="w-full rounded-[3mm] border-[0.4mm] border-dashed border-gold-deep bg-white/80 px-[5mm] py-[2.5mm]">
            <p lang="ne" className="text-[11pt] font-bold leading-snug text-crimson">QR बाट खुलेन भने वेबसाइट लिङ्क हातले टाइप गर्नुहोस्, अनि पासवर्ड हाल्नुहोस्</p>
            <p lang="en" className="text-[9.5pt] leading-snug">If the QR doesn&apos;t open, type the website link by hand, then enter the password</p>
            <div className="mt-[2mm] flex items-center justify-center gap-[5mm]">
              <span className="text-[15pt] font-bold tracking-wide text-ink">{displayHost}</span>
              <span className="flex items-center gap-[1.5mm]">
                <span lang="ne" className="text-[10pt] font-bold">पासवर्ड <span lang="en" className="font-normal">/ Password</span></span>
                {pin.split("").map((d, i) => (
                  <span key={i} className="grid h-[8mm] w-[6.5mm] place-items-center rounded-[1mm] border-[0.4mm] border-crimson bg-white text-[13pt] font-bold text-crimson">{d}</span>
                ))}
              </span>
            </div>
          </div>

          {/* required message */}
          <div>
            <p lang="ne" className="text-[21pt] font-bold leading-snug text-crimson">विवाहको तस्बिर लिएर दुलहा-दुलहीलाई उपहार दिऔं</p>
            <p lang="en" className="mt-[1mm] text-[14.5pt] text-ink">Capture &amp; gift wedding photos to the bride &amp; groom</p>
          </div>

          {/* 3 steps */}
          <div className="relative grid w-full grid-cols-3 gap-[3mm]">
            <div className="absolute left-[17%] right-[17%] top-[6mm] border-t-[0.6mm] border-dashed border-gold" aria-hidden="true" />
            {[["१", "क्यामेरा खोलेर स्क्यान गर्नुहोस्", "Scan with your camera"], ["२", "फोटो खिच्नुहोस् वा छान्नुहोस्", "Take or choose photos"], ["३", "उपहार पठाउनुहोस्", "Tap Send"]].map(([n, ne, en]) => (
              <div key={n} className="relative">
                <StepFlowerPrint n={n} />
                <b lang="ne" className="mt-[1.5mm] block text-[11pt] leading-snug">{ne}</b>
                <span lang="en" className="block text-[9.5pt]">{en}</span>
              </div>
            ))}
          </div>

        </div>
      </div>
    </>
  );
}

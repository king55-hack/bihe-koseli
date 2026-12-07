import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { APP, PORTFOLIO_MODE } from "@/lib/config";
import { safeEqual } from "@/lib/security";
import { PrintButton } from "@/components/PrintButton";

export const metadata: Metadata = { title: `${APP.nameEn} — QR Poster`, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function Marigold({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true">
      {Array.from({ length: 12 }).map((_, i) => (
        <ellipse key={i} cx="0" cy="-30" rx="9" ry="18" fill={i % 2 ? "#E09F3E" : "#F0B14F"} transform={`rotate(${i * 30})`} />
      ))}
      <circle r="14" fill="#8B1E3F" /><circle r="6" fill="#E09F3E" />
    </svg>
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

  // Vector SVG → razor sharp at any print size. Error-correction H survives smudges/folds.
  const svg = await QRCode.toString(link, { type: "svg", errorCorrectionLevel: "H", margin: 2, color: { dark: "#1F1F1F", light: "#FFFFFF" } });
  const qrSrc = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

  return (
    <>
      <style>{`
        @page { size: A4; margin: 0; }
        @media print { .no-print { display: none !important; } body { background: #fff !important; } .sheet { box-shadow: none !important; margin: 0 !important; } }
        .sheet { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
      `}</style>

      <div className="no-print flex flex-col items-center gap-3 p-5 text-center">
        {PORTFOLIO_MODE && <p className="rounded-full bg-ink px-4 py-1 text-sm font-semibold text-gold">✨ Portfolio Demo Mode — sample poster</p>}
        <PrintButton />
        <p className="max-w-md text-sm text-[#444]">Tip: in the print dialog choose <b>A4</b>, margins <b>None</b>, and turn <b>Background graphics</b> ON.</p>
      </div>

      <div className="sheet relative mx-auto my-4 flex h-[297mm] w-[210mm] flex-col items-center overflow-hidden bg-cream shadow-2xl">
        {/* Nepali-style border: crimson frame, marigold garlands, corner flowers */}
        <div className="absolute inset-[7mm] border-[3mm] border-crimson" />
        <div className="absolute inset-[13mm] border-[0.6mm] border-gold" />
        <div className="garland absolute left-[13mm] right-[13mm] top-[16mm]" />
        <div className="garland absolute bottom-[16mm] left-[13mm] right-[13mm]" />
        {[["left-[4mm] top-[4mm]"], ["right-[4mm] top-[4mm]"], ["left-[4mm] bottom-[4mm]"], ["right-[4mm] bottom-[4mm]"]].map(([pos]) => (
          <div key={pos} className={`absolute ${pos}`}><Marigold size={88} /></div>
        ))}

        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-[26mm] text-center">
          <p className="text-[26pt] font-bold tracking-wide text-gold-deep">{APP.nameEn} ({APP.nameNe})</p>
          <h1 className="mt-2 text-[40pt] font-bold leading-tight text-crimson">
            {APP.groomNe} <span className="text-gold">♥</span> {APP.brideNe}
          </h1>
          <p className="text-[18pt] text-ink">{APP.groomEn} &amp; {APP.brideEn}</p>

          <div className="my-[7mm] rounded-[6mm] border-[1.2mm] border-gold bg-white p-[4mm]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrSrc} alt="QR code — scan to share photos" className="h-[100mm] w-[100mm]" />
          </div>

          <p lang="ne" className="text-[22pt] font-bold leading-snug text-crimson">विवाहको तस्बिर लिएर दुलहा-दुलहीलाई उपहार दिऔं</p>
          <p lang="en" className="mt-1 text-[16pt] text-ink">Capture &amp; gift wedding photos to the bride &amp; groom</p>

          <div className="mt-[7mm] grid w-full grid-cols-3 gap-[4mm] text-[12pt]">
            {[["१", "क्यामेरा खोलेर स्क्यान गर्नुहोस्", "Scan with your phone camera"], ["२", "फोटो खिच्नुहोस् वा छान्नुहोस्", "Take or choose photos"], ["३", "उपहार पठाउनुहोस्", "Tap Send"]].map(([n, ne, en]) => (
              <div key={n} className="rounded-[4mm] border-[0.6mm] border-gold bg-white px-[3mm] py-[3mm]">
                <div className="mx-auto mb-1 grid h-[9mm] w-[9mm] place-items-center rounded-full bg-gold font-bold text-ink">{n}</div>
                <b lang="ne" className="block leading-snug">{ne}</b>
                <span lang="en" className="block text-[10pt]">{en}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

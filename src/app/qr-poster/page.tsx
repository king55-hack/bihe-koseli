import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { APP, PORTFOLIO_MODE } from "@/lib/config";
import { couple } from "@/lib/couple";
import { safeEqual } from "@/lib/security";
import { PrintButton } from "@/components/PrintButton";

export const metadata: Metadata = { title: `${APP.nameEn} — QR Poster`, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/* eslint-disable @next/next/no-img-element */
function StepFlowerPrint({ n }: { n: string }) {
  return (
    <span className="relative mx-auto grid h-[15mm] w-[15mm] place-items-center">
      <img src="/icons/marigold-print.png" alt="" className="absolute inset-0 h-full w-full" />
      <span className="relative grid h-[8mm] w-[8mm] place-items-center rounded-full bg-cream text-[14pt] font-bold leading-none text-crimson shadow-[0_0_0_0.4mm_#E09F3E]">{n}</span>
    </span>
  );
}

export default async function QrPoster({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const { key } = await searchParams;

  // The QR contains the secret PIN, so this page is NOT public.
  // Real mode: needs ?key=POSTER_KEY. Portfolio mode: shows a harmless demo.
  const posterKey = process.env.POSTER_KEY;
  if (!PORTFOLIO_MODE && !(posterKey && typeof key === "string" && safeEqual(key, posterKey))) notFound();

  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://photos.rajanrimal.com.np").replace(/\/$/, ""); // the real address, also when previewing locally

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
        {[["left-[0mm] top-[0mm]"], ["right-[0mm] top-[0mm]"], ["left-[0mm] bottom-[0mm]"], ["right-[0mm] bottom-[0mm]"]].map(([pos]) => (
          <img key={pos} src="/icons/marigold-print.png" alt="" className={`absolute h-[27mm] w-[27mm] ${pos}`} />
        ))}
        <img src="/icons/marigold-garland-print.png" alt="" className="absolute left-[12mm] top-[13mm] w-[186mm]" />
        <div className="garland absolute bottom-[15mm] left-[26mm] right-[26mm] !h-[4mm]" />

        <div className="absolute inset-x-[24mm] bottom-[24mm] top-[54mm] flex flex-col items-center justify-between text-center">
          {/* brand + couple */}
          <div>
            <p className="text-[32pt] font-bold leading-none text-crimson">{APP.nameNe}</p>
            <p className="mt-[1.5mm] text-[14pt] font-semibold uppercase tracking-[0.35em] text-gold-deep">{APP.nameEn}</p>
            <div className="mx-auto my-[3mm] flex items-center justify-center gap-[3mm]" aria-hidden="true">
              <span className="h-[0.4mm] w-[26mm] bg-gold" /><span className="h-[2.5mm] w-[2.5mm] rotate-45 bg-crimson" /><span className="h-[0.4mm] w-[26mm] bg-gold" />
            </div>
            <h1 className="text-[36pt] font-bold leading-tight text-crimson">
              {names.groomNe} <span className="text-gold">♥</span> {names.brideNe}
            </h1>
            <p className="text-[16pt] text-ink">{names.groomEn} &amp; {names.brideEn}</p>
          </div>

          {/* QR in a temple-arch frame */}
          <div className="bg-crimson p-[2.2mm]" style={{ borderRadius: "42mm 42mm 5mm 5mm" }}>
            <div className="border-[0.6mm] border-gold bg-cream px-[7mm] pb-[5mm] pt-[16mm]" style={{ borderRadius: "40mm 40mm 3.5mm 3.5mm" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrSrc} alt="QR code — scan to share photos" className="mx-auto block h-[64mm] w-[64mm] bg-white" />
            </div>
          </div>

          {/* right under the QR: what to do if it will not open */}
          <div className="w-full rounded-[3mm] border-[0.4mm] border-dashed border-gold-deep bg-white/80 px-[5mm] py-[2.5mm]">
            <p lang="ne" className="text-[13pt] font-bold leading-snug text-crimson">QR बाट खुलेन भने वेबसाइट लिङ्क हातले टाइप गर्नुहोस्, अनि पासवर्ड हाल्नुहोस्</p>
            <p lang="en" className="text-[10pt] leading-snug">If the QR doesn&apos;t open, type the website link by hand, then enter the password</p>
            <div className="mt-[2mm] flex items-center justify-center gap-[4mm]">
              <span className="whitespace-nowrap text-[18pt] font-bold tracking-wide text-ink">{displayHost}</span>
              <span className="flex items-center gap-[1.5mm]">
                <span lang="ne" className="whitespace-nowrap text-[12pt] font-bold">पासवर्ड <span lang="en" className="font-normal">/ Password</span></span>
                {pin.split("").map((d, i) => (
                  <span key={i} className="grid h-[10mm] w-[8mm] place-items-center rounded-[1mm] border-[0.5mm] border-crimson bg-white text-[16pt] font-bold text-crimson">{d}</span>
                ))}
              </span>
            </div>
          </div>

          {/* required message */}
          <div>
            <p lang="ne" className="text-[20.5pt] font-bold leading-snug text-crimson">विवाहको तस्बिर लिएर दुलहा-दुलहीलाई उपहार दिऔं</p>
            <p lang="en" className="mt-[1mm] text-[14.5pt] text-ink">Capture &amp; gift wedding photos to the bride &amp; groom</p>
          </div>

          {/* 3 steps */}
          <div className="relative grid w-full grid-cols-3 gap-[3mm]">
            <div className="absolute left-[17%] right-[17%] top-[8.5mm] border-t-[0.6mm] border-dashed border-gold" aria-hidden="true" />
            {[["१", "क्यामेरा खोलेर स्क्यान गर्नुहोस्", "Scan with your camera"], ["२", "फोटो खिच्नुहोस् वा छान्नुहोस्", "Take or choose photos"], ["३", "उपहार पठाउनुहोस्", "Tap Send"]].map(([n, ne, en]) => (
              <div key={n} className="relative">
                <StepFlowerPrint n={n} />
                <b lang="ne" className="mt-[1.5mm] block text-[13pt] leading-snug">{ne}</b>
                <span lang="en" className="block text-[11pt]">{en}</span>
              </div>
            ))}
          </div>

        </div>
      </div>
    </>
  );
}

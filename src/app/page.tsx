import { APP, PORTFOLIO_MODE } from "@/lib/config";
import { Bi } from "@/components/Bi";
import { Footer } from "@/components/Footer";
import { Uploader } from "@/components/Uploader";
import { Mandala } from "@/components/ornaments";

export default function Home() {
  return (
    <div className="relative isolate mx-auto min-h-dvh w-full max-w-[430px] overflow-x-clip bg-cream pb-[max(2.5rem,env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      {PORTFOLIO_MODE && (
        <div role="status" className="sticky top-0 z-50 bg-ink px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-center text-[0.8rem] font-semibold text-gold">
          ✨ {APP.nameEn} • Portfolio Demo Mode
        </div>
      )}

      {/* very subtle mandala watermarks (4 % opacity) behind everything */}
      <Mandala className="pointer-events-none absolute left-1/2 top-[340px] -z-10 w-[640px] max-w-none -translate-x-1/2" />
      <Mandala className="pointer-events-none absolute bottom-[-180px] left-1/2 -z-10 w-[560px] max-w-none -translate-x-1/2 rotate-12" />

      <header className="relative bg-crimson px-4 pb-4 pt-[98px] text-white">
        {/* marigold garland hanging in swags (transparent PNG, flowers only) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/marigold-border.png" alt="" aria-hidden="true" width={430} height={93} className="pointer-events-none absolute inset-x-0 top-0 h-auto w-full" fetchPriority="high" />
        <div className="relative flex min-h-[84px] items-center justify-center">
          {/* logo: top-left, on a small cream badge so it stays visible on crimson */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt={`${APP.nameEn} logo`}
            width={190}
            height={192}
            className="absolute left-0 top-0 h-auto w-[72px] rounded-xl bg-cream p-1 shadow-sm"
            fetchPriority="high"
          />
          <div className="px-[84px] text-center">
            <p className="text-xs tracking-wide text-gold-light">
              {APP.nameNe} · {APP.nameEn}
            </p>
            <h1 className="my-0.5 text-[1.5rem] font-bold leading-tight">
              {APP.groomNe} <span className="text-gold">♥</span> {APP.brideNe}
              <span className="block text-base font-normal opacity-90">
                {APP.groomEn} &amp; {APP.brideEn}
              </span>
            </h1>
          </div>
        </div>
        <Bi
          ne="विवाहको तस्बिर लिएर दुलहा-दुलहीलाई उपहार दिऔं"
          en="Capture & gift your wedding photos to the bride & groom"
          className="mt-3 text-center"
        />
      </header>
      <div className="scallop" aria-hidden="true" />

      <main className="px-3 pt-4">
        <noscript>
          <p className="mb-4 rounded-2xl border-2 border-gold bg-[#FFF3DC] p-3 text-center">
            <b>यो पेज चलाउन JavaScript खोल्नुहोस्।</b><br />Please turn on JavaScript to send photos.
          </p>
        </noscript>
        <div className="invite-card">
          {/* marigold corner accents */}
          {/* eslint-disable @next/next/no-img-element */}
          <img src="/icons/marigold.png" alt="" width={56} height={29} aria-hidden="true" className="icon-blend pointer-events-none absolute -left-4 -top-3 z-10 w-14 -rotate-12" />
          <img src="/icons/marigold.png" alt="" width={56} height={29} aria-hidden="true" className="icon-blend pointer-events-none absolute -right-4 -top-3 z-10 w-14 rotate-12 -scale-x-100" />
          <img src="/icons/marigold.png" alt="" width={56} height={29} aria-hidden="true" className="icon-blend pointer-events-none absolute -bottom-3 -left-4 z-10 w-14 rotate-12" />
          <img src="/icons/marigold.png" alt="" width={56} height={29} aria-hidden="true" className="icon-blend pointer-events-none absolute -bottom-3 -right-4 z-10 w-14 -rotate-12 -scale-x-100" />
          {/* eslint-enable @next/next/no-img-element */}
          <div className="mb-5 flex items-center justify-center gap-2" aria-hidden="true">
            <span className="h-px w-14 bg-gold" /><span className="h-2 w-2 rotate-45 bg-crimson" /><span className="h-2.5 w-2.5 rotate-45 border-2 border-gold" /><span className="h-2 w-2 rotate-45 bg-crimson" /><span className="h-px w-14 bg-gold" />
          </div>
          <Uploader />
        </div>
      </main>
      <Footer />
    </div>
  );
}

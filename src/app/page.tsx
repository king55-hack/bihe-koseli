import { APP, PORTFOLIO_MODE } from "@/lib/config";
import { Bi } from "@/components/Bi";
import { Footer } from "@/components/Footer";
import { Uploader } from "@/components/Uploader";

export default function Home() {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] bg-cream pb-[max(2.5rem,env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      {PORTFOLIO_MODE && (
        <div role="status" className="sticky top-0 z-50 bg-ink px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-center text-[0.8rem] font-semibold text-gold">
          ✨ {APP.nameEn} • Portfolio Demo Mode
        </div>
      )}
      <div className="garland" aria-hidden="true" />
      <header className="bg-crimson px-5 pb-6 pt-5 text-center text-white">
        <p className="text-sm tracking-wide text-gold-light">
          {APP.nameNe} · {APP.nameEn}
        </p>
        <h1 className="my-1 text-[1.7rem] font-bold">
          {APP.groomNe} <span className="text-gold">♥</span> {APP.brideNe}
          <span className="block text-base font-normal opacity-90">
            {APP.groomEn} &amp; {APP.brideEn}
          </span>
        </h1>
        <Bi
          ne="विवाहको तस्बिर लिएर दुलहा-दुलहीलाई उपहार दिऔं"
          en="Capture & gift your wedding photos to the bride & groom"
          className="mt-3"
        />
      </header>
      <main className="px-4 pt-5">
        <Uploader />
      </main>
      <Footer />
    </div>
  );
}

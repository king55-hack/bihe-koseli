import { APP } from "@/lib/config";
import { Bi } from "@/components/Bi";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] bg-cream pb-10">
      <div className="garland" aria-hidden="true" />
      <main className="px-6 py-14 text-center">
        <div className="text-6xl" aria-hidden="true">🌼</div>
        <h1 className="mt-4 text-2xl text-crimson">
          <Bi ne="यो पेज भेटिएन" en="We couldn't find this page" />
        </h1>
        <p className="mt-3">
          <Bi ne="चिन्ता नगर्नुहोस्, फोटो पठाउने पेजमा फर्कनुहोस्।" en="No worries — let's go back and send your photos." />
        </p>
        <a href="/" className="mt-8 block min-h-[72px] rounded-[20px] bg-crimson px-4 py-3 text-[1.2rem] text-white shadow-[0_4px_0_var(--color-crimson-dark)]">
          <Bi ne="मुख्य पेजमा जानुहोस्" en={`Back to ${APP.nameEn}`} />
        </a>
      </main>
      <Footer />
    </div>
  );
}

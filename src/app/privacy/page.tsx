import type { Metadata } from "next";
import { APP } from "@/lib/config";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: `Privacy / गोपनीयता — ${APP.nameEn}`,
  robots: { index: true, follow: true },
};

const UPDATED = "2026-12-07";

function Section({ ne, en, children }: { ne: string; en: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="text-xl font-bold text-crimson">
        <span lang="ne">{ne}</span> <span lang="en" className="text-base font-normal text-ink">/ {en}</span>
      </h2>
      <div className="mt-2 space-y-2">{children}</div>
    </section>
  );
}

export default function Privacy() {
  // Read at build time on the server. Falls back to the notification address (the couple's dedicated wedding Gmail).
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL || process.env.NOTIFY_EMAIL;
  return (
    <div className="mx-auto min-h-dvh max-w-[640px] bg-cream pb-12">
      <div className="garland" aria-hidden="true" />
      <header className="bg-crimson px-5 py-5 text-white">
        <p className="text-sm text-gold">{APP.nameEn} ({APP.nameNe})</p>
        <h1 className="text-2xl font-bold">गोपनीयता नीति <span className="text-base font-normal">/ Privacy Policy</span></h1>
        <p className="text-sm opacity-90">Last updated: {UPDATED}</p>
      </header>

      <main className="px-5 pt-2 leading-relaxed">
        <Section ne="यो के हो?" en="What is this?">
          <p lang="ne">{APP.nameNe} {APP.groomNe} र {APP.brideNe} को विवाहमा पाहुनाहरूले खिचेका तस्बिर दुलहा-दुलहीलाई उपहार दिने सानो वेबसाइट हो।</p>
          <p lang="en">{APP.nameEn} is a small private website where wedding guests gift photos to {APP.groomEn} &amp; {APP.brideEn}. It is not a commercial service.</p>
        </Section>

        <Section ne="हामी के जम्मा गर्छौं" en="What we collect">
          <ul className="list-disc space-y-1 pl-6">
            <li lang="en"><b>Photos</b> you choose to send (compressed in your phone first; location data is removed).</li>
            <li lang="en"><b>Your name</b> — optional, only what you type, used to name the folder and the email.</li>
            <li lang="en"><b>Your IP address</b> — kept only briefly in the server&apos;s memory to block abuse (rate limiting). It is not saved to any database.</li>
            <li lang="en">The 4-digit code is kept in your browser tab only (session storage) so a refresh doesn&apos;t ask again.</li>
          </ul>
          <p lang="ne">तपाईंले पठाएको फोटो, (ऐच्छिक) नाम, र दुरुपयोग रोक्न केही बेरका लागि IP ठेगाना मात्र प्रयोग हुन्छ।</p>
          <p lang="en">We do <b>not</b> use accounts, advertising, analytics or tracking cookies, and we do not sell or share data.</p>
        </Section>

        <Section ne="कसरी प्रयोग हुन्छ" en="How it is used">
          <p lang="en">Your photos are saved in a private Google Drive folder owned by the couple, and the couple receive one email saying a guest sent photos. Only the couple can open them.</p>
          <p lang="ne">फोटो दुलहा-दुलहीको निजी Google Drive फोल्डरमा सुरक्षित हुन्छ र उहाँहरूलाई एउटा इमेल जान्छ।</p>
        </Section>

        <Section ne="Google सेवाहरू" en="Google services">
          <p lang="en">
            The site connects <b>only to the couple&apos;s own dedicated wedding Google account</b> (never to a guest&apos;s account) to (1) store the uploaded photos in one Google Drive folder and (2) send the notification email through Gmail.
          </p>
          <p lang="en">
            To work with that pre-made folder, Google requires the site to hold the &quot;Drive&quot; permission for the wedding account. The site only writes new photo files inside that one folder and only reads that folder to organise guest sub-folders. It never reads, changes or deletes anything else, and never reads any inbox or contacts. The wedding account is used for nothing else.
          </p>
          <p lang="en">
            {APP.nameEn}&apos;s use and transfer of information received from Google APIs adheres to the{" "}
            <a className="text-crimson underline" href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements.
          </p>
        </Section>

        <Section ne="तपाईंको फोनमा सुरक्षित" en="Saved on your phone">
          <p lang="en">If you pick photos but leave before tapping Send, the (already shrunk) photos are kept <b>only inside your own phone&apos;s browser</b> for 24 hours so you can finish later. They are never sent anywhere until you tap Send, and they are deleted after sending, when you remove them, or after 24 hours.</p>
          <p lang="ne">Send नथिची निस्कनुभयो भने फोटो २४ घण्टासम्म तपाईंकै फोनमा मात्र सुरक्षित रहन्छ। Send थिचेपछि, हटाएपछि वा २४ घण्टापछि मेटिन्छ।</p>
        </Section>

        <Section ne="कति समय राखिन्छ / हटाउने" en="Retention & deletion">
          <p lang="en">Photos are kept by the couple as wedding memories. If you want a photo you sent to be removed, ask the couple and they will delete it from Drive.</p>
          <p lang="ne">तपाईंले पठाएको फोटो हटाउन चाहनुभयो भने दुलहा-दुलहीलाई भन्नुहोस्, उहाँहरूले हटाइदिनुहुन्छ।</p>
        </Section>

        <Section ne="सम्पर्क / हटाउने अनुरोध" en="Contact & removal requests">
          <p lang="en">
            {contact ? <>Email: <a className="text-crimson underline" href={`mailto:${contact}`}>{contact}</a></> : <>Please ask {APP.groomEn} or {APP.brideEn} directly.</>}
          </p>
        </Section>

        <p className="mt-10"><a href="/" className="inline-flex min-h-12 items-center text-crimson underline">← फर्कनुहोस् / Back to {APP.nameEn}</a></p>
      </main>
      <Footer />
    </div>
  );
}

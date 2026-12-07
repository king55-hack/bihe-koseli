import type { Metadata } from "next";
import "@fontsource/noto-sans/400.css";
import "@fontsource/noto-sans/600.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/600.css";
import "@fontsource/noto-sans-devanagari/700.css";
import "./globals.css";
import { APP } from "@/lib/config";

export const metadata: Metadata = {
  title: `${APP.nameEn} (${APP.nameNe}) — ${APP.groomEn} & ${APP.brideEn}`,
  description: "Capture & gift wedding photos to the bride & groom",
  robots: { index: false, follow: false }, // private event
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ne">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}

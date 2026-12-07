import type { Metadata, Viewport } from "next";
import "@fontsource/noto-sans/400.css";
import "@fontsource/noto-sans/600.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/600.css";
import "@fontsource/noto-sans-devanagari/700.css";
import "./globals.css";
import { APP } from "@/lib/config";

export const metadata: Metadata = {
  title: `${APP.nameEn} (${APP.nameNe})`, // no names: the title is visible to anyone
  description: "Capture & gift wedding photos to the bride & groom",
  robots: { index: false, follow: false }, // private event
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1, // no maximumScale: elders must be able to pinch-zoom
  viewportFit: "cover", // use the full screen on notched phones (we add safe-area padding)
  themeColor: "#8B1E3F", // crimson browser bar on Android
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ne">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}

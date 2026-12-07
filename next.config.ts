import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Conservative CSP. 'unsafe-inline' scripts are required by Next.js's own hydration
// snippets (a nonce-based policy would make every page dynamic). Everything else is locked to our origin.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", // blob: = photo previews, data: = QR poster
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:", // image-compression web worker
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  // The magic link carries ?pin=XXXX — never leak it to other sites via Referer.
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  // camera must stay allowed for "Take a Photo Now"
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
  { key: "Content-Security-Policy", value: csp },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["sharp"],
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default nextConfig;

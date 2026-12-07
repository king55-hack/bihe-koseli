// Self-host the image-compression worker script so guests' phones never contact a third-party CDN.
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/vendor", { recursive: true });
copyFileSync(
  "node_modules/browser-image-compression/dist/browser-image-compression.js",
  "public/vendor/browser-image-compression.js",
);
console.log("vendor: browser-image-compression copied to public/vendor/");

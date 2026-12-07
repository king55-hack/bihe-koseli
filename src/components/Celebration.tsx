"use client";
import { useEffect } from "react";

const COLORS = ["#F59E0B", "#EA580C", "#D4AF37", "#8B1E3F"]; // marigold, deep orange, gold, royal crimson
const DURATION_MS = 3500;
// A curved petal outline (canvas-confetti scales and rotates it per particle).
const PETAL_PATH = "M0 -10 C 7 -8 8 5 0 10 C -8 5 -7 -8 0 -10 Z";

/** 3.5 s gentle shower of petal-shaped confetti. Mounted only on the Thank-You screen. */
export function Celebration() {
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let cancelled = false;
    let reset: (() => void) | undefined;

    import("canvas-confetti").then(({ default: confetti }) => {
      if (cancelled) return;
      const petal = confetti.shapeFromPath({ path: PETAL_PATH });
      // useWorker:false → no blob: worker, so it works under our strict CSP.
      const fire = confetti.create(undefined, { resize: true, useWorker: false, disableForReducedMotion: true });
      reset = () => fire.reset();
      const end = performance.now() + DURATION_MS;
      let last = 0;
      const frame = (now: number) => {
        if (cancelled || now > end) return;
        if (now - last > 90) { // a few petals every ~90 ms keeps it gentle
          last = now;
          fire({
            particleCount: 3, startVelocity: 12, spread: 70, angle: 90, ticks: 260, gravity: 0.55, drift: (Math.random() - 0.5) * 1.2,
            origin: { x: Math.random(), y: -0.05 }, shapes: [petal], scalar: 1.7, colors: COLORS, flat: false,
          });
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }).catch(() => { /* animation is optional */ });

    return () => { cancelled = true; cancelAnimationFrame(raf); reset?.(); };
  }, []);

  return null;
}

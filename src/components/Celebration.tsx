"use client";
import { useEffect, useState } from "react";

type Piece = { id: number; petal: boolean; left: number; delay: number; dur: number; size: number; color: string; dx: number; rot: number };

const PETAL = ["#E09F3E", "#F0B14F", "#F2A93B", "#D98A1F", "#C97B12"]; // marigold shades
const CONFETTI = ["#8B1E3F", "#A8325A", "#8B1E3F", "#E09F3E", "#FFFDF9"]; // crimson-heavy

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function make(): Piece[] {
  return Array.from({ length: 64 }, (_, id) => {
    const petal = id % 2 === 0; // half marigold petals, half crimson/gold confetti
    const palette = petal ? PETAL : CONFETTI;
    return {
      id, petal,
      left: rnd(0, 100),
      delay: rnd(0, 2.2),
      dur: rnd(4.2, 7.5),
      size: petal ? rnd(11, 20) : rnd(9, 15),
      color: palette[Math.floor(Math.random() * palette.length)],
      dx: rnd(-80, 80),
      rot: rnd(240, 900) * (Math.random() < 0.5 ? -1 : 1),
    };
  });
}

/** Falling marigold petals + crimson confetti. Mounted only on the Thank-You screen; removes itself after ~11 s. */
export function Celebration() {
  const [pieces] = useState(make);
  const [done, setDone] = useState(false);
  const [reduced] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const t = setTimeout(() => setDone(true), 11_000);
    return () => clearTimeout(t);
  }, []);

  if (done || reduced) return null; // respect "reduce motion"

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-fall"
          style={{ left: `${p.left}%`, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`, ["--dx" as string]: `${p.dx}px`, ["--rot" as string]: `${p.rot}deg` }}
        >
          <span
            className="confetti-sway"
            style={p.petal
              ? { width: p.size, height: p.size * 1.55, background: `radial-gradient(ellipse at 40% 30%, #FFE2A6, ${p.color} 70%)`, borderRadius: "55% 45% 55% 45% / 70% 70% 30% 30%" }
              : { width: p.size * 0.65, height: p.size, background: p.color, borderRadius: 1.5, boxShadow: "0 0 0 0.5px rgba(139,30,63,.25)" }}
          />
        </span>
      ))}
    </div>
  );
}

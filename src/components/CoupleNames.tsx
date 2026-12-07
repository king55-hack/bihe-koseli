"use client";
import { useEffect, useState } from "react";
import { COUPLE_EVENT, GENERIC_COUPLE, type Couple } from "@/lib/config";

/** The heading. It shows general words until the guest's code is accepted, then the couple's names. */
export function CoupleNames() {
  const [c, setC] = useState<Couple>(GENERIC_COUPLE);
  useEffect(() => {
    const show = (e: Event) => setC((e as CustomEvent<Couple>).detail);
    window.addEventListener(COUPLE_EVENT, show);
    return () => window.removeEventListener(COUPLE_EVENT, show);
  }, []);
  return (
    <h1 className="my-0.5 text-[1.5rem] font-bold leading-tight">
      {c.groomNe} <span className="text-gold">♥</span> {c.brideNe}
      <span className="block text-base font-normal opacity-90">
        {c.groomEn} &amp; {c.brideEn}
      </span>
    </h1>
  );
}

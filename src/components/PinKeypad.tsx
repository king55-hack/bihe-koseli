"use client";
import { useState } from "react";
import { PIN_LENGTH } from "@/lib/config";
import { Bi } from "./Bi";
import { KButton } from "./KButton";

/** Simple keypad (4 digits by default). Big buttons, auto-submits on the last digit. */
export function PinKeypad({
  onSubmit, error, busy,
}: { onSubmit: (pin: string) => void; error: string | null; busy: boolean }) {
  const [pin, setPin] = useState("");

  function press(d: string) {
    if (busy || pin.length >= PIN_LENGTH) return;
    const next = pin + d;
    setPin(next);
    if (next.length === PIN_LENGTH) {
      onSubmit(next);
      setTimeout(() => setPin(""), 500);
    }
  }

  return (
    <section className="text-center" aria-label="PIN">
      <Bi ne="गोप्य कोड हाल्नुहोस्" en={`Enter the ${PIN_LENGTH}-digit code from the table card`} className="text-crimson text-xl" />
      <div className="my-5 flex justify-center gap-3" aria-live="polite" aria-label={`${pin.length} of ${PIN_LENGTH} digits`}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => i).map((i) => (
          <span key={i} className={`h-5 w-5 rotate-45 border-2 border-crimson ${i < pin.length ? "bg-crimson" : "bg-white"}`} />
        ))}
      </div>
      {error && <p role="alert" className="mb-4 rounded-2xl border-2 border-gold bg-[#FFF3DC] p-3">{error}</p>}
      <div className="grid grid-cols-3 gap-x-3 gap-y-4">
        {["1","2","3","4","5","6","7","8","9"].map((d) => (
          <KButton key={d} variant="cream" size="sm" disabled={busy} onClick={() => press(d)}>{d}</KButton>
        ))}
        <span />
        <KButton variant="cream" size="sm" disabled={busy} onClick={() => press("0")}>0</KButton>
        <KButton variant="cream" size="sm" disabled={busy} onClick={() => setPin((p) => p.slice(0, -1))} aria-label="मेट्नुहोस् / Delete">⌫</KButton>
      </div>
    </section>
  );
}

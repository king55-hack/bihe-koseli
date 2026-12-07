/** Step number on a real marigold photo (public/icons/marigold-step.png). */
export function StepFlower({ n }: { n: number }) {
  return (
    <span className="relative inline-grid h-[48px] w-[48px] flex-none place-items-center" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/marigold-step.png" alt="" width={48} height={48} className="absolute inset-0 h-full w-full drop-shadow-sm" />
      <span className="relative grid h-[24px] w-[24px] place-items-center rounded-full bg-cream text-[0.95rem] font-bold leading-none text-crimson shadow-[0_0_0_1.5px_#E09F3E]">{n}</span>
    </span>
  );
}

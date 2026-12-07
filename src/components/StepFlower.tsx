/** Step number inside a marigold flower (instead of a plain circle). */
export function StepFlower({ n }: { n: number }) {
  return (
    <span className="relative inline-grid h-[46px] w-[46px] flex-none place-items-center" aria-hidden="true">
      <svg viewBox="-50 -50 100 100" className="absolute inset-0 h-full w-full">
        {Array.from({ length: 10 }).map((_, i) => (
          <ellipse key={i} cx="0" cy="-33" rx="12" ry="17" fill={i % 2 ? "#E09F3E" : "#F0B14F"} transform={`rotate(${i * 36})`} />
        ))}
        <circle r="27" fill="#E09F3E" />
      </svg>
      <span className="relative text-[1.15rem] font-bold text-ink">{n}</span>
    </span>
  );
}

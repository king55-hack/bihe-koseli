/** Bilingual label: Nepali (bold, first) over English (smaller). */
export function Bi({ ne, en, className = "" }: { ne: string; en: string; className?: string }) {
  return (
    <span className={`block ${className}`}>
      <span lang="ne" className="block font-bold leading-snug">{ne}</span>
      <span lang="en" className="block text-[0.85em] font-normal opacity-95">{en}</span>
    </span>
  );
}

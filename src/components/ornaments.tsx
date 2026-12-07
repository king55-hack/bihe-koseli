/** Shared Nepali-wedding ornaments (pure SVG, no images to download). */

export function Flower({ cx, cy, r, a = "#F0B14F", b = "#E09F3E", petals = 8 }: { cx: number; cy: number; r: number; a?: string; b?: string; petals?: number }) {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {Array.from({ length: petals }).map((_, i) => (
        <ellipse key={i} cx="0" cy={-r * 0.62} rx={r * 0.34} ry={r * 0.52} fill={i % 2 ? b : a} transform={`rotate(${(360 / petals) * i})`} />
      ))}
      <circle r={r * 0.3} fill="#8B1E3F" />
      <circle r={r * 0.12} fill="#E09F3E" />
    </g>
  );
}

export function Marigold({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true">
      {Array.from({ length: 12 }).map((_, i) => (
        <ellipse key={i} cx="0" cy="-30" rx="9" ry="18" fill={i % 2 ? "#E09F3E" : "#F0B14F"} transform={`rotate(${i * 30})`} />
      ))}
      <circle r="14" fill="#8B1E3F" /><circle r="6" fill="#E09F3E" />
    </svg>
  );
}

/**
 * Top-of-page border: a string of marigolds (सयपत्री) with gold filigree scrolls between them,
 * framed by two fine gold lines. Tiles seamlessly at any width.
 */
export function FestiveBorder() {
  const scroll = "M0 15 C 6 3, 17 3, 17 12 C 17 18, 9 18, 9 13 C 9 9, 14 9, 14 12";
  return (
    <svg width="100%" height="38" aria-hidden="true" className="block" role="presentation">
      <defs>
        <pattern id="fb" width="64" height="38" patternUnits="userSpaceOnUse">
          {/* filigree scrolls, mirrored either side of the flower */}
          <g fill="none" stroke="#B87D22" strokeWidth="1.4" strokeLinecap="round" transform="translate(4 4)">
            <path d={scroll} />
            <path d="M17 12 C 21 15, 25 15, 27 13" />
            <circle cx="28.5" cy="12.5" r="1.6" fill="#E09F3E" stroke="none" />
          </g>
          <g fill="none" stroke="#B87D22" strokeWidth="1.4" strokeLinecap="round" transform="translate(60 4) scale(-1 1)">
            <path d={scroll} />
            <path d="M17 12 C 21 15, 25 15, 27 13" />
            <circle cx="28.5" cy="12.5" r="1.6" fill="#E09F3E" stroke="none" />
          </g>
          <Flower cx={32} cy={19} r={13} petals={12} />
          <circle cx="6" cy="30" r="1.4" fill="#8B1E3F" /><circle cx="58" cy="30" r="1.4" fill="#8B1E3F" />
        </pattern>
      </defs>
      <rect width="100%" height="2.5" y="0" fill="#8B1E3F" />
      <rect width="100%" height="1" y="4.5" fill="#E09F3E" />
      <rect width="100%" height="38" y="0" fill="url(#fb)" />
      <rect width="100%" height="1" y="35" fill="#E09F3E" />
      <rect width="100%" height="2.5" y="35.5" fill="#8B1E3F" />
    </svg>
  );
}

/** Large low-contrast mandala used as a background watermark (opacity set by the caller). */
export function Mandala({ className = "", opacity = 0.04 }: { className?: string; opacity?: number }) {
  const ring = (n: number, r: number, rx: number, ry: number, fill = "none") =>
    Array.from({ length: n }).map((_, i) => (
      <ellipse key={`${n}-${r}-${i}`} cx="0" cy={-r} rx={rx} ry={ry} fill={fill} stroke="#8B1E3F" strokeWidth="1.2" transform={`rotate(${(360 / n) * i})`} />
    ));
  return (
    <svg viewBox="-200 -200 400 400" className={className} aria-hidden="true" role="presentation" style={{ opacity }}>
      <g fill="none" stroke="#8B1E3F" strokeWidth="1.2">
        <circle r="190" /><circle r="184" strokeDasharray="2 5" /><circle r="150" /><circle r="110" /><circle r="70" /><circle r="34" /><circle r="12" fill="#8B1E3F" />
        {ring(24, 168, 7, 14)}
        {ring(16, 130, 13, 30)}
        {ring(12, 90, 12, 26)}
        {ring(8, 52, 9, 20)}
        {Array.from({ length: 48 }).map((_, i) => (
          <circle key={i} cx="0" cy="-178" r="2.2" fill="#8B1E3F" stroke="none" transform={`rotate(${(360 / 48) * i + 3.75})`} />
        ))}
      </g>
    </svg>
  );
}

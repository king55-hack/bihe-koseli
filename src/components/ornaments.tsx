/** Shared Nepali-wedding ornaments (pure SVG). */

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

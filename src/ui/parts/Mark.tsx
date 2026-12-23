/** One closed thread of the rosette: seven swings in two turns, exactly as the 3D lace is drawn. */
const thread = Array.from({ length: 281 }, (_, k) => {
  const t = (k / 280) * Math.PI * 2;
  const r = 10.6 + 5.6 * Math.cos(7 * t);
  const a = 2 * t - Math.PI / 2;
  return `${k ? 'L' : 'M'}${(20 + r * Math.cos(a)).toFixed(2)} ${(20 + r * Math.sin(a)).toFixed(2)}`;
}).join('');

/** The house's mark: a rosette around an empty centre. */
export function Mark({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="20" cy="20" r="18.6" strokeWidth="0.7" />
      <path d={`${thread}Z`} strokeWidth="0.85" />
      <circle cx="20" cy="20" r="3.1" strokeWidth="1.1" />
    </svg>
  );
}

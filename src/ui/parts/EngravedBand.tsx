const WIDTH = 1200;
const HEIGHT = 40;

/** Interlaced sine threads, as along the edge of a banknote. */
const threads = Array.from({ length: 9 }, (_, i) => {
  const phase = (i / 9) * Math.PI * 2;
  let d = '';
  for (let x = 0; x <= WIDTH; x += 6) {
    const swell = 9 + 7 * Math.sin((x / WIDTH) * Math.PI * 24 + phase * 2);
    const y = HEIGHT / 2 + swell * Math.sin((x / WIDTH) * Math.PI * 36 + phase);
    d += `${x ? 'L' : 'M'}${x} ${y.toFixed(1)}`;
  }
  return d;
});

export function EngravedBand({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" aria-hidden="true">
      {threads.map((d) => (
        <path key={d} d={d} strokeWidth="0.7" />
      ))}
    </svg>
  );
}

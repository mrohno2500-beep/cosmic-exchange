import { useEffect, useRef } from 'react';
import { siderealTime } from '@/content/sky';

/** Live Greenwich sidereal time. Writes straight to the page, once a second. */
export function SiderealClock({ className }: { className?: string }) {
  const digits = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const tick = () => void (digits.current && (digits.current.textContent = siderealTime()));
    tick();
    const id = setInterval(tick, 997); // a sidereal second is a little short of ours
    return () => clearInterval(id);
  }, []);
  return (
    <p className={className} title="The time by the stars, at Greenwich">
      Sidereal time <span ref={digits}>00:00:00</span>
    </p>
  );
}

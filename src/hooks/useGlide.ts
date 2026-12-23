import { useEffect } from 'react';
import { live } from '@/state/stage';

let cancel: (() => void) | null = null;

const swell = (t: number) => (t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2);

/** Scrolls the page to a position on one long ease, and yields at once to the visitor. */
export function glideTo(top: number) {
  cancel?.();
  const from = scrollY;
  const distance = Math.max(0, Math.min(top, document.documentElement.scrollHeight - innerHeight)) - from;
  if (Math.abs(distance) < 2) return;
  if (live.reducedMotion) {
    scrollTo(0, from + distance);
    return;
  }
  const duration = Math.min(3200, 1100 + Math.sqrt(Math.abs(distance) / innerHeight) * 620);
  const start = performance.now();
  const interruptions = ['wheel', 'touchstart', 'keydown'] as const;
  let id = 0;
  const stop = () => {
    cancelAnimationFrame(id);
    for (const type of interruptions) removeEventListener(type, yieldTo);
    cancel = null;
  };
  // Anything the visitor does from now on wins; the key press that started this glide does not count.
  const yieldTo = (event: Event) => {
    if (event.timeStamp > start) stop();
  };
  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, now - start) / duration);
    scrollTo(0, from + distance * swell(t));
    if (t < 1) id = requestAnimationFrame(step);
    else stop();
  };
  for (const type of interruptions) addEventListener(type, yieldTo, { passive: true });
  cancel = stop;
  id = requestAnimationFrame(step);
}

/** Where the page must be for a section's first shot to be framed. */
function framing(section: HTMLElement) {
  const box = (section.querySelector('[data-shot]') ?? section).getBoundingClientRect();
  return box.top + scrollY + box.height / 2 - innerHeight / 2;
}

/** Click handler for an in-page link: glide there instead of jumping. */
export const follow = (id: string) => (event: React.MouseEvent) => {
  event.preventDefault();
  goTo(id);
};

/** Opens on the section named in the address, and follows it if it changes. */
export function useAddress() {
  useEffect(() => {
    const section = document.getElementById(location.hash.slice(1));
    if (section) scrollTo({ top: framing(section), behavior: 'instant' });
    const changed = () => goTo(location.hash.slice(1));
    addEventListener('hashchange', changed);
    return () => removeEventListener('hashchange', changed);
  }, []);
}

/** Glides to a section's first framing, records it in the address and hands it the focus. */
export function goTo(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  glideTo(framing(target));
  try {
    history.replaceState(null, '', `#${id}`);
  } catch {
    // Some embedded frames refuse history changes; the glide is what matters.
  }
  target.querySelector<HTMLElement>('h1, h2')?.focus({ preventScroll: true });
}

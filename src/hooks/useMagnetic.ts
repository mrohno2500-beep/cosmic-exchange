import { useEffect, useRef } from 'react';
import { live } from '@/state/stage';

/**
 * Gives an element a little gravity: it leans towards a nearby pointer, and
 * publishes where the light falls on it as --mx and --my.
 */
export function useMagnetic<T extends HTMLElement>(strength = 0.22) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let id = 0;
    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    const settle = () => {
      x += (tx - x) * 0.14;
      y += (ty - y) * 0.14;
      el.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
      id = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(settle) : 0;
    };
    const lean = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const dx = event.clientX - (box.left - x + box.width / 2);
      const dy = event.clientY - (box.top - y + box.height / 2);
      const near = Math.abs(dx) < box.width / 2 + 28 && Math.abs(dy) < box.height / 2 + 28;
      tx = near && !live.reducedMotion ? dx * strength : 0;
      ty = near && !live.reducedMotion ? dy * strength : 0;
      el.style.setProperty('--mx', `${event.clientX - box.left}px`);
      el.style.setProperty('--my', `${event.clientY - box.top}px`);
      if (!id) id = requestAnimationFrame(settle);
    };
    addEventListener('pointermove', lean, { passive: true });
    return () => {
      removeEventListener('pointermove', lean);
      cancelAnimationFrame(id);
    };
  }, [strength]);
  return ref;
}

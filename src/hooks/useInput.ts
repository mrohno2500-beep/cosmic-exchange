import { useEffect } from 'react';
import { live } from '@/state/stage';

/** Feeds the pointer and the motion preference to the world. */
export function useInput() {
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const prefer = () => void (live.reducedMotion = motion.matches);
    prefer();
    motion.addEventListener('change', prefer);

    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      live.pointer.x = (event.clientX / innerWidth) * 2 - 1;
      live.pointer.y = 1 - (event.clientY / innerHeight) * 2;
      live.pointer.active = true;
    };
    const leave = () => void (live.pointer.active = false);
    addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    addEventListener('blur', leave);
    return () => {
      motion.removeEventListener('change', prefer);
      removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      removeEventListener('blur', leave);
    };
  }, []);
}

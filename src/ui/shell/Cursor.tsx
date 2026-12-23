import { useEffect, useRef, useState } from 'react';
import { useStage } from '@/state/stage';
import styles from './Cursor.module.css';

/** Names the gesture (`data-cursor`) beside the pointer: turn the ring, hold the hammer. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const [word, setWord] = useState('');
  const [shown, setShown] = useState(false);
  const [pressed, setPressed] = useState(false);
  const world = useStage((s) => s.world);

  useEffect(() => {
    const el = ref.current;
    if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let id = 0;
    const trail = () => {
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      id = Math.abs(tx - x) + Math.abs(ty - y) > 0.1 ? requestAnimationFrame(trail) : 0;
    };
    const move = (event: PointerEvent) => {
      tx = event.clientX;
      ty = event.clientY;
      if (!id) id = requestAnimationFrame(trail);
      const target = event.target as Element | null;
      const zone = target?.closest?.<HTMLElement>('[data-cursor]');
      const over = zone && !target?.closest('a, button, input');
      if (over) setWord(zone.dataset.cursor ?? '');
      setShown(Boolean(over));
    };
    const down = () => setPressed(true);
    const up = () => setPressed(false);
    const gone = () => setShown(false);
    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointerdown', down);
    addEventListener('pointerup', up);
    addEventListener('scroll', gone, { passive: true });
    document.documentElement.addEventListener('pointerleave', gone);
    return () => {
      cancelAnimationFrame(id);
      removeEventListener('pointermove', move);
      removeEventListener('pointerdown', down);
      removeEventListener('pointerup', up);
      removeEventListener('scroll', gone);
      document.documentElement.removeEventListener('pointerleave', gone);
    };
  }, []);

  return (
    <div ref={ref} className={`${styles.cursor} ${shown && world === 'live' ? styles.shown : ''} ${pressed ? styles.pressed : ''}`} aria-hidden="true">
      {word}
    </div>
  );
}

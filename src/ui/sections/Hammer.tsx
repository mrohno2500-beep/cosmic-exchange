import { useEffect, useRef } from 'react';
import { live, setStage, useStage } from '@/state/stage';
import { ThreadButton } from '../parts/ThreadLink';
import styles from './Hammer.module.css';

const says = {
  rest: 'Hold to raise the hammer. Let go, and it falls.',
  raised: 'Everything in the room leans in.',
  fallen: 'Heard in every room at once.',
};

/** Press and hold. The world lifts, and the wave goes out when you let go. */
export function Hammer() {
  const state = useStage((s) => s.hammer);
  const sound = useStage((s) => s.sound);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    if (state !== 'fallen') return;
    const id = setTimeout(() => setStage({ hammer: 'rest' }), 5200);
    return () => clearTimeout(id);
  }, [state]);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const raise = () => {
      if (live.holding) return;
      live.holding = true;
      setStage({ hammer: 'raised' });
    };
    const drop = () => {
      if (!live.holding) return;
      live.holding = false;
      setStage({ hammer: 'rest' }); // the director answers with 'fallen' if it was raised far enough
    };
    const press = (event: PointerEvent) => {
      const button = (event.target as Element).closest('button');
      const onHold = button?.dataset.hold !== undefined;
      if (button && !onHold) return;
      // With a mouse the whole section is the hammer; with a finger only the ring, so the page still scrolls.
      if (event.button !== 0 || (event.pointerType === 'touch' && !onHold)) return;
      raise();
    };
    const down = (event: KeyboardEvent) => {
      if ((event.key !== ' ' && event.key !== 'Enter') || !(event.target as Element).closest('[data-hold]')) return;
      event.preventDefault();
      if (!event.repeat) raise();
    };
    const up = (event: KeyboardEvent) => {
      if (event.key === ' ' || event.key === 'Enter') drop();
    };
    const quiet = (event: Event) => event.preventDefault();
    el.addEventListener('pointerdown', press);
    el.addEventListener('keydown', down);
    el.addEventListener('contextmenu', quiet);
    addEventListener('keyup', up);
    addEventListener('pointerup', drop);
    addEventListener('pointercancel', drop);
    addEventListener('blur', drop);
    return () => {
      el.removeEventListener('pointerdown', press);
      el.removeEventListener('keydown', down);
      el.removeEventListener('contextmenu', quiet);
      removeEventListener('keyup', up);
      removeEventListener('pointerup', drop);
      removeEventListener('pointercancel', drop);
      removeEventListener('blur', drop);
      live.holding = false;
    };
  }, []);

  return (
    <section ref={section} id="hammer" className={`${styles.hammer} ${styles[state] ?? ''}`} data-shot="hammer" data-cursor="Hold" aria-labelledby="hammer-title">
      <div className={`${styles.stage} passage`} data-words>
        <h2 id="hammer-title" tabIndex={-1}>
          One sound ends every sale
        </h2>
        <p aria-live="polite">{says[state]}</p>
        <button type="button" className={styles.hold} data-hold aria-label="Hold to raise the hammer">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            {[0, 1, 2].map((n) => (
              <circle key={n} className={styles.wave} cx="50" cy="50" r="49" vectorEffect="non-scaling-stroke" style={{ '--n': n } as React.CSSProperties} />
            ))}
            <circle cx="50" cy="50" r="49" vectorEffect="non-scaling-stroke" />
            <circle className={styles.fill} cx="50" cy="50" r="49" pathLength="1" />
          </svg>
          Hold
        </button>
        <ThreadButton className={styles.sound} aria-pressed={sound} onClick={() => setStage({ sound: !sound })}>
          {sound ? 'Sound is on' : 'Turn the sound on'}
        </ThreadButton>
      </div>
    </section>
  );
}

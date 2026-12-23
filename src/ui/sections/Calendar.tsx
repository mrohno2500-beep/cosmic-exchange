import { useEffect, useRef, useState } from 'react';
import { YEAR, dateToTurns, midnightConstellation, turnsToDate } from '@/content/sky';
import { live, useStage } from '@/state/stage';
import { ThreadButton } from '../parts/ThreadLink';
import styles from './Calendar.module.css';

const DAY = 1 / YEAR;
/** Hardest the ring can be thrown, in turns per millisecond: it runs on for about seven months at most. */
const FASTEST = 0.0014;
const long = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long' });
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/**
 * A year as a ring you turn by hand. The dial lives in the 3D world; this
 * component owns the date, the drag and the keyboard, and writes `live.dial`.
 */
export function Calendar() {
  const [date, setDate] = useState(() => new Date());
  const turns = useStage((s) => s.world !== 'still'); // a still image of the ring cannot be turned
  const handle = useRef<HTMLDivElement>(null);
  const spin = useRef({ id: 0, speed: 0 });
  const today = sameDay(date, new Date());

  const turnTo = (to: number) => {
    live.dial = to;
    const next = turnsToDate(to);
    setDate((was) => (sameDay(was, next) ? was : next));
  };
  const nudge = (days: number) => {
    cancelAnimationFrame(spin.current.id);
    turnTo(live.dial + days * DAY);
  };

  useEffect(() => {
    const el = handle.current;
    if (!el) return;
    const s = spin.current;
    let angle = 0;
    let last = 0;
    let held = false;
    const angleOf = (e: PointerEvent) => Math.atan2(e.clientY - live.centre.y, e.clientX - live.centre.x);

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      cancelAnimationFrame(s.id);
      held = true;
      angle = angleOf(e);
      last = e.timeStamp;
      s.speed = 0;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const now = angleOf(e);
      const by = Math.atan2(Math.sin(now - angle), Math.cos(now - angle));
      angle = now;
      // Turning the ring clockwise brings earlier days under the needle.
      const step = -by / (Math.PI * 2);
      const dt = Math.max(1, e.timeStamp - last);
      last = e.timeStamp;
      s.speed = Math.max(-FASTEST, Math.min(FASTEST, s.speed * 0.7 + (step / dt) * 0.3));
      turnTo(live.dial + step);
    };
    const up = (e: PointerEvent) => {
      if (!held) return;
      held = false;
      if (e.timeStamp - last > 80 || live.reducedMotion) s.speed = 0;
      // The ring is heavy: it runs on, then settles on the middle of a day.
      let then = performance.now();
      const coast = (now: number) => {
        const dt = Math.min(40, now - then);
        then = now;
        s.speed *= Math.exp(-dt / 420);
        if (Math.abs(s.speed) > 0.000004) {
          turnTo(live.dial + s.speed * dt);
          s.id = requestAnimationFrame(coast);
        } else turnTo((Math.floor(live.dial * YEAR) + 0.5) * DAY);
      };
      s.id = requestAnimationFrame(coast);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      cancelAnimationFrame(s.id);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [turns]);

  const keys = (event: React.KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 30, PageDown: -30 }[event.key];
    if (!by) return;
    event.preventDefault();
    nudge(by);
  };

  return (
    <section id="calendar" className={styles.calendar} data-shot="calendar" aria-labelledby="calendar-title">
      {turns && (
        <div
          ref={handle}
          className={styles.dial}
          data-cursor="Turn"
          role="slider"
          tabIndex={0}
          aria-label="Calendar ring"
          aria-valuemin={1}
          aria-valuemax={YEAR}
          aria-valuenow={Math.floor((live.dial % 1) * YEAR) + 1}
          aria-valuetext={long.format(date)}
          onKeyDown={keys}
        />
      )}
      <div className={`${styles.text} passage`} data-words>
        <h2 id="calendar-title" tabIndex={-1}>
          The house keeps star time
        </h2>
        <p>
          A day here is one turn of the sky: 23 hours, 56 minutes and 4 seconds. {turns ? 'Turn the ring to any date.' : 'Choose any date.'} Sessions will be set
          into it as they are announced.
        </p>
        <div className={styles.day}>
          <time dateTime={`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`}>{long.format(date)}</time>
          <p>
            {weekday.format(date)}. {midnightConstellation(date)} stands highest at midnight.
          </p>
          <p>No session is set.</p>
          <div>
            <ThreadButton onClick={() => nudge(-1)}>Day before</ThreadButton>
            <ThreadButton onClick={() => nudge(1)}>Day after</ThreadButton>
            <ThreadButton disabled={today} onClick={() => turnTo(dateToTurns(new Date()))}>
              Today
            </ThreadButton>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useRef } from 'react';
import { plateFields, rooms } from '@/content/rooms';
import { glideTo } from '@/hooks/useGlide';
import { setStage, useStage } from '@/state/stage';
import { EngravedBand } from '../parts/EngravedBand';
import { ThreadButton } from '../parts/ThreadLink';
import styles from './Rooms.module.css';

const vars = (n: number) => ({ '--n': n }) as React.CSSProperties;

/**
 * Five ways of showing a work, all empty. Scroll position is the single source
 * of truth: choosing a room glides the page to it, and the world follows.
 */
export function Rooms() {
  const current = useStage((s) => s.room);
  const marks = useRef<HTMLDivElement>(null);
  const index = Math.max(0, rooms.findIndex((room) => room.id === current));
  const room = rooms[index];

  // The room is whichever mark is nearest the middle of the screen, with or without the 3D world.
  useEffect(() => {
    const read = () => {
      const all = marks.current?.children;
      if (!all) return;
      const first = all[0].getBoundingClientRect().top;
      const span = all[all.length - 1].getBoundingClientRect().top - first;
      const n = Math.round(((innerHeight / 2 - first) / span) * (rooms.length - 1));
      setStage({ room: rooms[Math.min(rooms.length - 1, Math.max(0, n))].id });
    };
    read();
    addEventListener('scroll', read, { passive: true });
    addEventListener('resize', read);
    return () => {
      removeEventListener('scroll', read);
      removeEventListener('resize', read);
    };
  }, []);

  const visit = (n: number) => {
    const mark = marks.current?.children[n];
    if (mark) glideTo(mark.getBoundingClientRect().top + scrollY - innerHeight / 2);
  };

  const step = (event: React.KeyboardEvent) => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const next = Math.min(rooms.length - 1, Math.max(0, index + by));
    visit(next);
    event.currentTarget.querySelectorAll('button')[next]?.focus({ preventScroll: true });
  };

  return (
    <section id="rooms" className={styles.rooms} aria-labelledby="rooms-title">
      <div className={styles.marks} ref={marks} aria-hidden="true">
        {rooms.map(({ id }, n) => (
          <i key={id} data-shot={id} style={vars(n)} />
        ))}
      </div>
      <div className={styles.stage}>
        <div className={styles.guide} data-words>
          <h2 id="rooms-title" tabIndex={-1}>
            Five rooms, lit and waiting
          </h2>
          <ul className={styles.names} onKeyDown={step}>
            {rooms.map(({ id, name, purpose }, n) => (
              <li key={id} aria-current={id === current ? 'true' : undefined}>
                <button type="button" onClick={() => visit(n)}>
                  {name}
                </button>
                <div className={styles.purpose}>
                  <p>{purpose}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className={styles.pager}>
            <ThreadButton disabled={index === 0} onClick={() => visit(index - 1)}>
              Previous room
            </ThreadButton>
            <ThreadButton disabled={index === rooms.length - 1} onClick={() => visit(index + 1)}>
              Next room
            </ThreadButton>
          </div>
        </div>
        <aside className={styles.plate} aria-live="polite" key={room.id}>
          <EngravedBand className={styles.band} />
          <h3>{room.name}</h3>
          <dl>
            {plateFields.map(({ key, label }, n) => (
              <div key={key} style={vars(n)}>
                <dt>{label}</dt>
                <dd className={room.work ? styles.filled : undefined}>{room.work?.[key]}</dd>
              </div>
            ))}
          </dl>
          {!room.work && <small>Reserved. This plate will carry the first work shown here.</small>}
        </aside>
      </div>
    </section>
  );
}

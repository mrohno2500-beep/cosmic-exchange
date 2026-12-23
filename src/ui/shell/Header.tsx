import { useEffect, useRef, useState } from 'react';
import { destinations, house, paddle } from '@/content/house';
import { useActiveSection } from '@/hooks/useActiveSection';
import { follow, glideTo } from '@/hooks/useGlide';
import { setStage, useStage } from '@/state/stage';
import { GoldPlate } from '../parts/GoldPlate';
import { Mark } from '../parts/Mark';
import styles from './Header.module.css';

export function Header() {
  const open = useStage((s) => s.open || s.world === 'still');
  const sound = useStage((s) => s.sound);
  const active = useActiveSection([...destinations.map((d) => d.id), paddle.id]);
  const [moved, setMoved] = useState(false);

  useEffect(() => {
    const read = () => setMoved(scrollY > innerHeight * 0.35);
    read();
    addEventListener('scroll', read, { passive: true });
    return () => removeEventListener('scroll', read);
  }, []);

  return (
    <header className={`${styles.header} ${moved ? styles.moved : ''} ${open ? '' : styles.closed}`}>
      <a
        className={styles.brand}
        href="#entrance"
        aria-label={`${house.name}, back to the entrance`}
        onClick={(event) => {
          event.preventDefault();
          glideTo(0);
        }}
      >
        <Mark />
        {house.name}
      </a>
      <Current active={active} />
      <div className={styles.tools}>
        <button type="button" className={styles.sound} aria-pressed={sound} aria-label="Sound" title={sound ? 'Sound on' : 'Sound off'} onClick={() => setStage({ sound: !sound })}>
          <svg viewBox="0 0 26 18" aria-hidden="true">
            <path d="M1 9q3-15 6 0t6 0 6 0 6 0" vectorEffect="non-scaling-stroke" />
          </svg>
        </button>
        <button type="button" className={`${styles.text} ${styles.signin}`} onClick={() => setStage({ panel: 'signin' })}>
          Sign in
        </button>
        <GoldPlate small quiet className={styles.cta} href={`#${paddle.id}`} onClick={follow(paddle.id)}>
          {paddle.label}
        </GoldPlate>
        <button type="button" className={`${styles.text} ${styles.menu}`} onClick={() => setStage({ panel: 'menu' })}>
          Menu
        </button>
      </div>
    </header>
  );
}

/** The navigation, underlined by a single thread that travels between the links and hums as it moves. */
function Current({ active }: { active: string | null }) {
  const list = useRef<HTMLUListElement>(null);
  const path = useRef<SVGPathElement>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const motion = useRef({ x: 0, w: 0, vx: 0, vw: 0, hum: 0, id: 0 });
  const aim = hovered ?? active;

  useEffect(() => {
    const m = motion.current;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const link = aim ? list.current?.querySelector<HTMLElement>(`[data-id="${aim}"]`) : null;
      const tx = link ? link.offsetLeft : m.x + m.w / 2;
      const tw = link ? link.offsetWidth : 0;
      if (m.w < 0.5 && link) m.x = tx + tw / 2; // appear in place rather than fly in
      m.vx += ((tx - m.x) * 90 - m.vx * 15) * dt;
      m.vw += ((tw - m.w) * 90 - m.vw * 15) * dt;
      m.x += m.vx * dt;
      m.w = Math.max(0, m.w + m.vw * dt);
      m.hum += (Math.min(1, (Math.abs(m.vx) + Math.abs(m.vw)) / 380) - m.hum) * Math.min(1, dt * 6);
      let d = '';
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const y = 7 + Math.sin(u * m.w * 0.42 + now * 0.03) * Math.sin(u * Math.PI) * m.hum * 5;
        d += `${i ? 'L' : 'M'}${(m.x + u * m.w).toFixed(1)} ${y.toFixed(2)}`;
      }
      path.current?.setAttribute('d', d);
      const resting = Math.abs(m.vx) + Math.abs(m.vw) < 0.4 && m.hum < 0.01 && Math.abs(tw - m.w) < 0.3;
      m.id = resting ? 0 : requestAnimationFrame(draw);
    };
    m.id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(m.id);
  }, [aim]);

  return (
    <nav className={styles.nav} aria-label="Main">
      <ul ref={list} onPointerLeave={() => setHovered(null)}>
        {destinations.map(({ id, label }) => (
          <li key={id}>
            <a data-id={id} href={`#${id}`} aria-current={active === id ? 'true' : undefined} onClick={follow(id)} onPointerEnter={() => setHovered(id)}>
              {label}
            </a>
          </li>
        ))}
      </ul>
      <svg aria-hidden="true">
        <path ref={path} fill="none" strokeWidth="1.2" />
      </svg>
    </nav>
  );
}

import { useEffect, useState } from 'react';
import { locate, measureMarks, type ShotId } from '@/world/score/score';
import styles from './Stills.module.css';

/** Rendered from the same scene, for browsers that cannot draw it live. */
const files: Partial<Record<ShotId, string>> = {
  arrival: 'arrival', gravity: 'gravity', emblem: 'emblem', saleroom: 'saleroom', rotunda: 'rotunda', nave: 'nave',
  cabinet: 'cabinet', veil: 'veil', calendar: 'calendar', hammer: 'hammer', paddle: 'paddle', close: 'close',
};

export function Stills() {
  const [shot, setShot] = useState<ShotId>('arrival');
  const [seen, setSeen] = useState<ShotId[]>(['arrival']);

  useEffect(() => {
    const read = () => {
      const { from, to, t } = locate(scrollY);
      const next = t < 0.5 ? from : to;
      setShot(next);
      setSeen((was) => (was.includes(next) ? was : [...was, next]));
    };
    const measure = () => {
      measureMarks();
      read();
    };
    measure();
    addEventListener('scroll', read, { passive: true });
    addEventListener('resize', measure);
    return () => {
      removeEventListener('scroll', read);
      removeEventListener('resize', measure);
    };
  }, []);

  return (
    <div aria-hidden="true">
      {seen.map((id) => (
        <img key={id} className={`${styles.still} ${id === shot ? styles.shown : ''}`} src={`./stills/${files[id]}.webp`} alt="" />
      ))}
    </div>
  );
}

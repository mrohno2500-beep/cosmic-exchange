import { paddle } from '@/content/house';
import { follow } from '@/hooks/useGlide';
import { useStage } from '@/state/stage';
import { GoldPlate } from '../parts/GoldPlate';
import { SiderealClock } from '../parts/SiderealClock';
import { ThreadLink } from '../parts/ThreadLink';
import styles from './Entrance.module.css';

const lines = ['Where the universe', 'changes hands'];

export function Entrance() {
  const open = useStage((s) => s.open || s.world === 'still');
  return (
    <section id="entrance" className={`${styles.entrance} ${open ? '' : styles.closed}`} aria-labelledby="entrance-title">
      <div className={`${styles.frame} leave`} data-shot="arrival">
        <div className={styles.words} data-words>
          <h1 id="entrance-title">
            {lines.map((line, n) => (
              <span key={line} className={styles.line} style={{ '--n': n } as React.CSSProperties}>
                <span>{line} </span>
              </span>
            ))}
          </h1>
          <p className={styles.lead}>The Cosmic Exchange is an auction house beyond Earth, open by introduction to collectors of every world.</p>
          <div className={styles.actions}>
            <GoldPlate href="#house" onClick={follow('house')}>
              Enter the house
            </GoldPlate>
            <ThreadLink href={`#${paddle.id}`} onClick={follow(paddle.id)}>
              {paddle.label}
            </ThreadLink>
          </div>
        </div>
        <div className={styles.status}>
          <p>The rooms are lit. Nothing is on view yet.</p>
          <SiderealClock />
        </div>
      </div>
    </section>
  );
}

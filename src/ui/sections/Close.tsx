import { destinations, house, paddle } from '@/content/house';
import { follow, glideTo } from '@/hooks/useGlide';
import { setStage } from '@/state/stage';
import { EngravedBand } from '../parts/EngravedBand';
import { SiderealClock } from '../parts/SiderealClock';
import { ThreadButton, ThreadLink } from '../parts/ThreadLink';
import styles from './Close.module.css';

export function Close() {
  return (
    <footer className={styles.close} data-shot="close">
      <div className={styles.columns} data-words>
        <div>
          <h3>{house.line}</h3>
          <p>A fictional house, built as a design study. Nothing here is for sale, and nothing you type leaves this page.</p>
        </div>
        <nav aria-label="Footer">
          <h3>Visit</h3>
          <ul>
            {destinations.map(({ id, label }) => (
              <li key={id}>
                <ThreadLink href={`#${id}`} onClick={follow(id)}>
                  {label}
                </ThreadLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.collect}>
          <h3>Collect</h3>
          <ul>
            <li>
              <ThreadLink href={`#${paddle.id}`} onClick={follow(paddle.id)}>
                {paddle.label}
              </ThreadLink>
            </li>
            <li>
              <ThreadButton onClick={() => setStage({ panel: 'signin' })}>Sign in</ThreadButton>
            </li>
          </ul>
        </div>
        <div>
          <h3>The rosette</h3>
          <p>About two hundred closed curves around an empty centre, drawn live as you look at it.</p>
        </div>
      </div>
      <EngravedBand className={styles.band} />
      <p className={styles.name}>{house.name}</p>
      <div className={styles.foot}>
        <SiderealClock />
        <ThreadButton onClick={() => glideTo(0)}>Back to the entrance</ThreadButton>
      </div>
    </footer>
  );
}

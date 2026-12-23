import { useState } from 'react';
import { setStage, useStage } from '@/state/stage';
import { digits } from '@/world/rosette/forms';
import { GoldPlate } from '../parts/GoldPlate';
import styles from './Paddle.module.css';

/** Four digits that always belong to the same name. */
const paddleNumber = (name: string) => String(1000 + Math.floor(digits(`${name} paddle`)() * 9000));

export function Paddle() {
  const name = useStage((s) => s.name);
  const [asked, setAsked] = useState<string | null>(null);
  const clean = name.trim();

  const ask = (event: React.FormEvent) => {
    event.preventDefault();
    if (clean) setAsked(clean);
    else document.getElementById('paddle-name')?.focus();
  };

  return (
    <section id="paddle" className={styles.paddle} data-shot="paddle" aria-labelledby="paddle-title">
      <div className={`${styles.text} passage`} data-words>
        <h2 id="paddle-title" tabIndex={-1}>
          Your name, drawn in orbit
        </h2>
        <p>Collectors here bid under a rosette of their own. Type your name and the house weaves it. The same letters always draw the same curve.</p>
        <form className={styles.form} onSubmit={ask}>
          <label htmlFor="paddle-name">Your name</label>
          <div className={styles.field}>
            <input
              id="paddle-name"
              name="collector"
              dir="auto"
              autoComplete="off"
              spellCheck={false}
              maxLength={40}
              placeholder="Type it here"
              value={name}
              onChange={(event) => {
                setStage({ name: event.target.value });
                setAsked(null);
              }}
            />
          </div>
          <div className={styles.row}>
            <GoldPlate type="submit">Request this paddle</GoldPlate>
            {clean && (
              <p className={styles.number}>
                Paddle
                <b>{paddleNumber(clean)}</b>
              </p>
            )}
          </div>
          <p className={styles.note} role="status">
            {asked
              ? `Paddle ${paddleNumber(asked)} is drawn for ${asked}. This is a preview of the house, so nothing was sent and nothing is saved.`
              : 'Your name stays on this page.'}
          </p>
        </form>
      </div>
    </section>
  );
}

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { destinations, paddle } from '@/content/house';
import { goTo } from '@/hooks/useGlide';
import { setStage, useStage, type Panel } from '@/state/stage';
import { EngravedBand } from '../parts/EngravedBand';
import { GoldPlate } from '../parts/GoldPlate';
import { ThreadButton } from '../parts/ThreadLink';
import styles from './Panel.module.css';

const close = () => setStage({ panel: null });

/** A native dialog that follows the stage: focus, Escape and inertness come from the browser. */
function Dialog({ name, label, className, children }: { name: Exclude<Panel, null>; label: string; className: string; children: ReactNode }) {
  const open = useStage((s) => s.panel === name);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`${styles.panel} ${className}`}
      aria-label={label}
      onClose={() => open && close()}
      onClick={(event) => event.target === ref.current && close()}
    >
      {children}
    </dialog>
  );
}

function Shut({ label }: { label: string }) {
  return (
    <button type="button" className={styles.shut} aria-label={label} onClick={close}>
      <svg viewBox="0 0 18 18" aria-hidden="true">
        <path d="M2 2l14 14M16 2L2 16" />
      </svg>
    </button>
  );
}

const leaveFor = (id: string) => () => {
  close();
  goTo(id);
};

export function SignIn() {
  const [answer, setAnswer] = useState('');
  return (
    <Dialog name="signin" label="Sign in" className={styles.card}>
      <div className={styles.body}>
        <Shut label="Close sign in" />
        <h2>Show your paddle</h2>
        <p>Your number opens the rooms you have been introduced to.</p>
        <EngravedBand className={styles.band} />
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const typed = new FormData(event.currentTarget).get('paddle');
            setAnswer(typed ? `Paddle ${typed} is not in the register. The house has not issued any yet, so request yours first.` : 'Enter the four digits on your paddle.');
          }}
        >
          <label htmlFor="signin-paddle">Paddle number</label>
          <input id="signin-paddle" name="paddle" inputMode="numeric" pattern="[0-9]*" maxLength={4} autoComplete="off" placeholder="0000" onChange={() => setAnswer('')} />
          <div className={styles.row}>
            <GoldPlate small type="submit">
              Sign in
            </GoldPlate>
            <ThreadButton onClick={leaveFor(paddle.id)}>{paddle.label}</ThreadButton>
          </div>
          <p className={styles.answer} role="status">
            {answer}
          </p>
        </form>
      </div>
    </Dialog>
  );
}

export function Menu() {
  return (
    <Dialog name="menu" label="Menu" className={styles.menu}>
      <Shut label="Close menu" />
      <nav aria-label="Menu">
        <ul>
          {[...destinations, paddle].map(({ id, label }, n) => (
            <li key={id} style={{ '--n': n } as React.CSSProperties}>
              <a
                href={`#${id}`}
                onClick={(event) => {
                  event.preventDefault();
                  leaveFor(id)();
                }}
              >
                {label}
              </a>
            </li>
          ))}
          <li style={{ '--n': 5 } as React.CSSProperties}>
            <button type="button" onClick={() => setStage({ panel: 'signin' })}>
              Sign in
            </button>
          </li>
        </ul>
      </nav>
    </Dialog>
  );
}

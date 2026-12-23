import type { ComponentProps } from 'react';
import styles from './ThreadLink.module.css';

/** Twenty even waves, drawn once and stretched to the width of the word. */
const wave = `M0 6${' q 2.5 -5 5 0 t 5 0'.repeat(20)}`;

export function Thread() {
  return (
    <span className={styles.thread} aria-hidden="true">
      <svg viewBox="0 0 200 12" preserveAspectRatio="none" fill="none">
        <path d={wave} vectorEffect="non-scaling-stroke" strokeWidth="1.2" />
      </svg>
    </span>
  );
}

export function ThreadLink({ children, className = '', ...rest }: ComponentProps<'a'>) {
  return (
    <a className={`${styles.link} ${className}`} {...rest}>
      {children}
      <Thread />
    </a>
  );
}

export function ThreadButton({ children, className = '', ...rest }: ComponentProps<'button'>) {
  return (
    <button type="button" className={`${styles.link} ${className}`} {...rest}>
      {children}
      <Thread />
    </button>
  );
}

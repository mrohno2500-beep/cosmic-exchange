import type { ReactNode } from 'react';
import { useMagnetic } from '@/hooks/useMagnetic';
import styles from './GoldPlate.module.css';

interface Common {
  children: ReactNode;
  small?: boolean;
  /** Outlined instead of solid, where another plate on screen is the main action. */
  quiet?: boolean;
  className?: string;
}
type Props = Common &
  ({ href: string; onClick: (event: React.MouseEvent) => void } | { type: 'submit' | 'button'; onClick?: (event: React.MouseEvent) => void });

/** The one solid gold element on any screen: its most important action. */
export function GoldPlate({ children, small, quiet, className, ...rest }: Props) {
  const ref = useMagnetic<HTMLAnchorElement & HTMLButtonElement>(0.16);
  const name = [styles.plate, small && styles.small, quiet && styles.quiet, className].filter(Boolean).join(' ');
  if ('href' in rest) {
    return (
      <a ref={ref} className={name} href={rest.href} onClick={rest.onClick}>
        {children}
      </a>
    );
  }
  return (
    <button ref={ref} className={name} type={rest.type} onClick={rest.onClick}>
      {children}
    </button>
  );
}

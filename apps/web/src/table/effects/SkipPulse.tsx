import type { CSSProperties } from 'react';
import { SKIP_HOLD_MS } from '@lastcard/shared';
import styles from './SkipPulse.module.css';

interface Props {
  delay: number;
  onDone: () => void;
}

export function SkipPulse({ delay, onDone }: Props) {
  return (
    <div
      className={styles.skipPulse}
      style={{ animationDelay: `${delay}ms`, animationDuration: `${SKIP_HOLD_MS}ms` } as CSSProperties}
      aria-hidden="true"
      data-testid="skip-pulse"
      onAnimationEnd={e => e.target === e.currentTarget && onDone()}
    >
      <svg viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8" />
        <path d="M6.35 17.65L17.65 6.35" />
      </svg>
    </div>
  );
}

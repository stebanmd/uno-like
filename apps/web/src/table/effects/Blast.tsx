import type { CSSProperties } from 'react';
import { BURST } from '../CatchIcon';
import styles from './Blast.module.css';

interface Props {
  delay: number;
  onDone: () => void;
}

export function Blast({ delay, onDone }: Props) {
  return (
    <svg
      className={styles.blast}
      viewBox="0 0 104 104"
      style={{ animationDelay: `${delay}ms` } as CSSProperties}
      aria-hidden="true"
      data-testid="blast"
      onAnimationEnd={e => e.target === e.currentTarget && onDone()}
    >
      <polygon className={styles.outer} points={BURST} />
      <polygon className={styles.inner} points={BURST} />
    </svg>
  );
}

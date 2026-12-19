import type { CSSProperties } from 'react';
import { ChallengeIcon } from '../ChallengeIcon';
import styles from './ShoutBalloon.module.css';

interface Props {
  mark: string;
  delay?: number;
  onDone: () => void;
}

export function ShoutBalloon({ mark, delay = 0, onDone }: Props) {
  return (
    <div
      className={styles.shout}
      style={{ animationDelay: `${delay}ms` } as CSSProperties}
      data-mark={mark}
      aria-hidden="true"
      data-testid="shout"
      onAnimationEnd={e => e.target === e.currentTarget && onDone()}
    >
      {mark === 'challenge' ? <ChallengeIcon /> : mark}
    </div>
  );
}

export function StackTotal({ total }: { total: number }) {
  return (
    <div className={`${styles.shout} ${styles.stackTotal}`} data-mark="+" data-testid="stack-total" aria-hidden="true">
      +{total}
    </div>
  );
}

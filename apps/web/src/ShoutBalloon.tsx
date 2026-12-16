import type { CSSProperties } from 'react';
import styles from './Table.module.css';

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
      {mark}
    </div>
  );
}

import type { Shout } from './flight';
import styles from './Table.module.css';

interface Props { mark: Shout['mark']; onDone: () => void }

export function ShoutBalloon({ mark, onDone }: Props) {
  return (
    <div
      className={styles.shout}
      data-mark={mark}
      aria-hidden="true"
      data-testid="shout"
      onAnimationEnd={e => e.target === e.currentTarget && onDone()}
    >
      {mark}
    </div>
  );
}

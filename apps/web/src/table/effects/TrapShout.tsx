import { TRAP_SNAP_MS } from '@lastcard/shared';
import { useEffect, useState, type CSSProperties } from 'react';
import frames from './trap-frames.webp';
import styles from './TrapShout.module.css';

new Image().src = frames;

interface Props {
  count: number;
  delay: number;
  onDone: () => void;
}

export function TrapShout({ count, delay, onDone }: Props) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);
  if (!shown) return null;
  return (
    <div
      className={styles.shout}
      style={{ '--snap': `${TRAP_SNAP_MS}ms` } as CSSProperties}
      aria-hidden="true"
      data-testid="trap-shout"
      onAnimationEnd={e => e.target === e.currentTarget && onDone()}
    >
      <span className={styles.trap} style={{ backgroundImage: `url(${frames})` }} />
      <span className={styles.count}>+{count}</span>
    </div>
  );
}

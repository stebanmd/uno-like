import { useState } from 'react';
import styles from './Table.module.css';

export function TurnBar({ msLeft, waiting }: { msLeft: number; waiting: boolean }) {
  const [duration] = useState(msLeft);
  return (
    <div className={styles.turnBar} data-waiting={waiting} aria-hidden="true">
      <div style={{ animationDuration: `${duration}ms` }} />
    </div>
  );
}

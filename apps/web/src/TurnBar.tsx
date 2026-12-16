import { useState } from 'react';
import styles from './Table.module.css';

export function TurnBar({ msLeft }: { msLeft: number }) {
  const [duration] = useState(msLeft);
  return (
    <div className={styles.turnBar} aria-hidden="true">
      <div style={{ animationDuration: `${duration}ms` }} />
    </div>
  );
}

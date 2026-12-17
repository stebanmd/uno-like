import { useState } from 'react';
import styles from './TurnBar.module.css';

interface Props {
  msLeft: number;
  turnMs: number;
  waiting: boolean;
}

export function TurnBar({ msLeft, turnMs, waiting }: Props) {
  const [delay] = useState(msLeft - turnMs);
  return (
    <div className={styles.turnBar} data-waiting={waiting} aria-hidden="true">
      <div style={{ animationDuration: `${turnMs}ms`, animationDelay: `${delay}ms` }} />
    </div>
  );
}

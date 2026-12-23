import { TURN_BAR_DELAY_MS } from '@lastcard/shared';
import { useState } from 'react';
import styles from './TurnBar.module.css';

interface Props {
  msLeft: number;
  turnMs: number;
  waiting: boolean;
}

export function TurnBar({ msLeft, turnMs, waiting }: Props) {
  const barMs = turnMs > TURN_BAR_DELAY_MS ? turnMs - TURN_BAR_DELAY_MS : turnMs;
  const [delay] = useState(msLeft - barMs);
  return (
    <div className={styles.turnBar} style={{ animationDelay: `${delay}ms` }} data-waiting={waiting} aria-hidden="true">
      <div style={{ animationDuration: `${barMs}ms`, animationDelay: `${delay}ms` }} />
    </div>
  );
}

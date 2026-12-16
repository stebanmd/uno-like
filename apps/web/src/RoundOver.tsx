import type { RoomView } from '@lastcard/shared';
import confetti from 'canvas-confetti';
import { useEffect } from 'react';
import { leaveRoom } from './socket';
import styles from './Table.module.css';

interface Props {
  room: RoomView;
  onPlayAgain: () => void;
}

function celebrate(): void {
  const burst = { particleCount: 90, spread: 70, startVelocity: 55, disableForReducedMotion: true, zIndex: 20 };
  void confetti({ ...burst, angle: 60, origin: { x: 0, y: 0.75 } });
  void confetti({ ...burst, angle: 120, origin: { x: 1, y: 0.75 } });
}

export function RoundOver({ room, onPlayAgain }: Props) {
  const winnerSeat = room.game?.winner ?? -1;
  const winner = room.seats[winnerSeat];
  const youWon = winnerSeat === room.you;

  useEffect(() => {
    if (!youWon) return;
    celebrate();
    return () => {
      confetti.reset();
    };
  }, [youWon]);

  return (
    <div className={styles.backdrop}>
      <div role="dialog" aria-modal="true" aria-label="Round over" className={`${styles.sheet} ${styles.roundOver}`} data-won={youWon}>
        <h2>{youWon ? 'You win!' : winner ? `${winner.name} wins` : 'Round over'}</h2>
        {!youWon && winner && <p className={styles.consolation}>Better luck next time…</p>}
        {room.you === room.hostSeat ? (
          <button className="primary" autoFocus onClick={onPlayAgain}>
            Play again
          </button>
        ) : (
          <p className={styles.waiting}>Waiting for the host…</p>
        )}
        <button onClick={leaveRoom}>Main menu</button>
      </div>
    </div>
  );
}

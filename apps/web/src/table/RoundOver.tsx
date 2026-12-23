import { RESULT_DELAY_MS, type RoomView } from '@lastcard/shared';
import confetti from 'canvas-confetti';
import { useEffect, useState } from 'react';
import sheetStyles from './Sheet.module.css';
import styles from './RoundOver.module.css';

interface Props {
  room: RoomView;
  onPlayAgain: () => void;
  onLeave: () => void;
}

function celebrate(): void {
  const burst = { particleCount: 90, spread: 70, startVelocity: 55, disableForReducedMotion: true, zIndex: 20 };
  void confetti({ ...burst, angle: 60, origin: { x: 0, y: 0.75 } });
  void confetti({ ...burst, angle: 120, origin: { x: 1, y: 0.75 } });
}

export function RoundOver({ room, onPlayAgain, onLeave }: Props) {
  const winnerSeat = room.game?.winner ?? -1;
  const winner = room.seats[winnerSeat];
  const youWon = winnerSeat === room.you;
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShown(true), RESULT_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!youWon || !shown) return;
    celebrate();
    return () => {
      confetti.reset();
    };
  }, [youWon, shown]);

  if (!shown) return null;
  return (
    <div className={sheetStyles.backdrop}>
      <div role="dialog" aria-modal="true" aria-label="Round over" data-arrows className={styles.roundOver} data-won={youWon}>
        <h2>{youWon ? 'You win!' : winner ? `${winner.name} wins` : 'Round over'}</h2>
        {!youWon && winner && <p className={styles.consolation}>Better luck next time…</p>}
        {room.you === room.hostSeat ? (
          <button className="primary" autoFocus onClick={onPlayAgain}>
            Play again
          </button>
        ) : (
          <p className={styles.waiting}>Waiting for the host…</p>
        )}
        <button aria-keyshortcuts="Escape" onClick={onLeave}>
          Main menu
        </button>
      </div>
    </div>
  );
}

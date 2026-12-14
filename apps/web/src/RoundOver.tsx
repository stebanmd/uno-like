import type { RoomView } from '@lastcard/shared';
import { leaveRoom } from './socket';
import styles from './Table.module.css';

interface Props { room: RoomView; onPlayAgain: () => void }

export function RoundOver({ room, onPlayAgain }: Props) {
  const winner = room.seats[room.game?.winner ?? -1];
  return (
    <div className={styles.backdrop}>
      <div role="dialog" aria-modal="true" aria-label="Round over" className={styles.sheet}>
        <h2>{winner ? `${winner.name} wins!` : 'Round over'}</h2>
        {room.you === room.hostSeat ? (
          <button className="primary" autoFocus onClick={onPlayAgain}>Play again</button>
        ) : (
          <p className={styles.waiting}>Waiting for the host…</p>
        )}
        <button onClick={leaveRoom}>Main menu</button>
      </div>
    </div>
  );
}

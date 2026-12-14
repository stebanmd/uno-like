import type { Card as CardData, Color, RoomView } from '@lastcard/shared';
import { useCallback, useState, type CSSProperties } from 'react';
import { Card } from './Card';
import { ColorPicker } from './ColorPicker';
import { describeAction } from './describeAction';
import { Hand } from './Hand';
import { leaveRoom } from './socket';
import { RoundOver } from './RoundOver';
import styles from './Table.module.css';
import { TurnBar } from './TurnBar';
import type { RoomActions } from './useRoom';

interface Props { room: RoomView; actions: RoomActions }

function arcPosition(index: number, count: number): CSSProperties {
  const angle = Math.PI - ((index + 1) * Math.PI) / (count + 1);
  return { '--x': `${50 + 44 * Math.cos(angle)}%`, '--y': `${46 - 40 * Math.sin(angle)}%` } as CSSProperties;
}

export function Table({ room, actions }: Props) {
  const game = room.game!;
  const [pendingWild, setPendingWild] = useState<number | null>(null);
  const cancelWild = useCallback(() => setPendingWild(null), []);
  const seatCount = room.seats.length;
  const others = Array.from({ length: seatCount - 1 }, (_, k) => (room.you + 1 + k) % seatCount);
  const myTurn = game.turn === room.you;

  const play = (card: CardData) =>
    card.color ? actions.move({ type: 'play', cardId: card.id }) : setPendingWild(card.id);
  const pickColor = (chosenColor: Color) => {
    if (pendingWild !== null) actions.move({ type: 'play', cardId: pendingWild, chosenColor });
    setPendingWild(null);
  };

  return (
    <main className={styles.table}>
      <section className={styles.opponents}>
        {others.map((seatIndex, i) => {
          const seat = room.seats[seatIndex];
          const active = game.turn === seatIndex && game.winner === null;
          const count = game.counts[seatIndex];
          return (
            <div key={seatIndex} className={styles.seat} data-active={active} data-offline={!seat.connected} style={arcPosition(i, others.length)}>
              <span className={styles.seatName}>{seat.bot || seat.takenOver ? '🤖 ' : ''}{seat.name}</span>
              <span className={styles.count}>{count} {count === 1 ? 'card' : 'cards'}</span>
              {active && room.turnEndsAt && <TurnBar endsAt={room.turnEndsAt} />}
            </div>
          );
        })}
      </section>

      <section className={styles.center}>
        <div className={styles.piles}>
          <button className={styles.pile} aria-label="Draw a card" disabled={!game.canDraw} onClick={() => actions.move({ type: 'draw' })}>
            <Card card={null} />
          </button>
          <Card card={game.top} />
        </div>
        <div className={styles.status}>
          <span className={styles.pill}>{game.direction === 1 ? '↻ clockwise' : '↺ counter-clockwise'}</span>
          <span className={styles.pill}><span className={styles.dot} data-color={game.color} />{game.color}</span>
        </div>
        <p className={styles.lastAction} data-testid="last-action" aria-live="polite">
          {game.lastAction ? describeAction(game.lastAction, room.seats) : ' '}
        </p>
      </section>

      <section className={styles.me}>
        {room.seats[room.you]?.takenOver && room.phase === 'playing' && (
          <p className={styles.banner}>A bot is playing for you until the next round.</p>
        )}
        <div className={styles.turnLine}>
          <span>{game.winner !== null ? '' : myTurn ? 'Your turn' : `${room.seats[game.turn].name}'s turn`}</span>
          <span className={styles.count}>{game.hand.length} {game.hand.length === 1 ? 'card' : 'cards'}</span>
          <button className={styles.leave} onClick={leaveRoom}>Leave</button>
        </div>
        {myTurn && room.turnEndsAt && <TurnBar endsAt={room.turnEndsAt} />}
        <div className={styles.actions}>
          {game.canPass && <button onClick={() => actions.move({ type: 'pass' })}>Keep card</button>}
          {game.canCallLast && <button className="primary" onClick={() => actions.move({ type: 'callLast' })}>LAST CARD!</button>}
          {game.canCatch && <button className={styles.catch} onClick={() => actions.move({ type: 'catch' })}>Catch!</button>}
        </div>
        <Hand view={game} myTurn={myTurn} onPlay={play} />
      </section>

      {pendingWild !== null && <ColorPicker onPick={pickColor} onCancel={cancelWild} />}
      {room.phase === 'finished' && <RoundOver room={room} onPlayAgain={actions.start} />}
    </main>
  );
}

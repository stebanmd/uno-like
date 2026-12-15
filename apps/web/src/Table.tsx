import type { Card as CardData, Color, GameView, RoomView } from '@lastcard/shared';
import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Card } from './Card';
import { cardLabel } from './cardLabel';
import { ColorPicker } from './ColorPicker';
import { describeAction } from './describeAction';
import { playToAnimate } from './flight';
import { FlyingCard } from './FlyingCard';
import { Hand } from './Hand';
import { leaveRoom } from './socket';
import { RoundOver } from './RoundOver';
import styles from './Table.module.css';
import { TurnBar } from './TurnBar';
import type { RoomActions } from './useRoom';

interface Props { room: RoomView; actions: RoomActions; muted: boolean; onToggleMute: () => void }

interface ActiveFlight { card: CardData; under: CardData; from: DOMRect; to: DOMRect }

const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function arcPosition(index: number, count: number): CSSProperties {
  const angle = Math.PI - ((index + 1) * Math.PI) / (count + 1);
  return { '--x': `${50 + 44 * Math.cos(angle)}%`, '--y': `${46 - 40 * Math.sin(angle)}%` } as CSSProperties;
}

export function Table({ room, actions, muted, onToggleMute }: Props) {
  const game = room.game!;
  const [pendingWild, setPendingWild] = useState<number | null>(null);
  const cancelWild = useCallback(() => setPendingWild(null), []);
  const seatCount = room.seats.length;
  const others = Array.from({ length: seatCount - 1 }, (_, k) => (room.you + 1 + k) % seatCount);
  const myTurn = game.turn === room.you;
  const [flight, setFlight] = useState<ActiveFlight | null>(null);
  const previousGame = useRef<GameView | null>(null);
  const lastClick = useRef<{ cardId: number; rect: DOMRect } | null>(null);
  const seatRefs = useRef<Record<number, HTMLElement | null>>({});
  const meRef = useRef<HTMLElement>(null);
  const pileRef = useRef<HTMLDivElement>(null);
  const endFlight = useCallback(() => setFlight(null), []);

  useLayoutEffect(() => {
    const previous = previousGame.current;
    previousGame.current = game;
    const next = playToAnimate(previous, game);
    const click = lastClick.current;
    const clicked = next && click?.cardId === next.card.id ? click.rect : null;
    lastClick.current = null;
    const startEl = next && (next.fromSeat === room.you ? meRef.current : seatRefs.current[next.fromSeat]);
    if (next && previous && startEl && pileRef.current && !prefersReducedMotion()) {
      const from = next.fromSeat === room.you && clicked ? clicked : startEl.getBoundingClientRect();
      setFlight({ card: next.card, under: previous.top, from, to: pileRef.current.getBoundingClientRect() });
      return;
    }
    setFlight(current => (current?.card.id === game.top.id ? current : null));
  }, [game, room.you]);

  const pileCard = flight ? flight.under : game.top;

  const play = (card: CardData, from: DOMRect) => {
    lastClick.current = { cardId: card.id, rect: from };
    if (card.color) actions.move({ type: 'play', cardId: card.id });
    else setPendingWild(card.id);
  };
  const pickColor = (chosenColor: Color) => {
    if (pendingWild !== null) actions.move({ type: 'play', cardId: pendingWild, chosenColor });
    setPendingWild(null);
  };

  return (
    <main className={styles.table}>
      <button className={styles.mute} aria-label="Mute sound" aria-pressed={muted} onClick={onToggleMute}>
        {muted ? '🔇' : '🔊'}
      </button>
      <section className={styles.opponents}>
        {others.map((seatIndex, i) => {
          const seat = room.seats[seatIndex];
          const active = game.turn === seatIndex && game.winner === null;
          const count = game.counts[seatIndex];
          return (
            <div key={seatIndex} ref={el => { seatRefs.current[seatIndex] = el; }} className={styles.seat} data-active={active} data-offline={!seat.connected} style={arcPosition(i, others.length)}>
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
          <div ref={pileRef} data-testid="discard" role="img" aria-label={`Discard pile: ${cardLabel(pileCard)}`}>
            <Card card={pileCard} />
          </div>
        </div>
        <div className={styles.status}>
          <span className={styles.pill}>{game.direction === 1 ? '↻ clockwise' : '↺ counter-clockwise'}</span>
          <span className={styles.pill}><span className={styles.dot} data-color={game.color} />{game.color}</span>
        </div>
        <p className={styles.lastAction} data-testid="last-action" aria-live="polite">
          {game.lastAction ? describeAction(game.lastAction, room.seats) : ' '}
        </p>
      </section>

      <section ref={meRef} className={styles.me}>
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

      {flight && <FlyingCard key={flight.card.id} card={flight.card} from={flight.from} to={flight.to} onDone={endFlight} />}
      {pendingWild !== null && <ColorPicker onPick={pickColor} onCancel={cancelWild} />}
      {room.phase === 'finished' && <RoundOver room={room} onPlayAgain={actions.start} />}
    </main>
  );
}

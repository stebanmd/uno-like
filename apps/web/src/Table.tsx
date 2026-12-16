import { SPIN_MS, type Card as CardData, type Color, type Move, type RoomView } from '@lastcard/shared';
import { useCallback, useState, type CSSProperties } from 'react';
import { Card } from './Card';
import { cardLabel } from './cardLabel';
import { ColorPicker } from './ColorPicker';
import { describeAction } from './describeAction';
import { ColorReveal } from './ColorReveal';
import { FlyingCard } from './FlyingCard';
import { Hand } from './Hand';
import { leaveRoom } from './socket';
import { RoundOver } from './RoundOver';
import { seatPosition } from './seatLayout';
import { ShoutBalloon } from './ShoutBalloon';
import { SkipPulse } from './SkipPulse';
import styles from './Table.module.css';
import { TurnBar } from './TurnBar';
import { useTableAnimations } from './useTableAnimations';

interface Props {
  room: RoomView;
  actions: { move: (move: Move) => void; start: () => void; resume: () => void };
  muted: boolean;
  onToggleMute: () => void;
}

function fanAngle(index: number, count: number): CSSProperties {
  const step = count > 1 ? Math.min(10, 70 / (count - 1)) : 0;
  return { '--a': `${(index - (count - 1) / 2) * step}deg` } as CSSProperties;
}

const WINNING_TILT_DEG = 10;

function CardFan({ count }: { count: number }) {
  return (
    <div className={styles.cardFan} role="img" aria-label={`${count} ${count === 1 ? 'card' : 'cards'}`}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} style={fanAngle(i, count)}>
          <Card card={null} />
        </span>
      ))}
    </div>
  );
}

interface SpinnerProps {
  direction: 1 | -1;
  pulse: { key: number; delay: number } | null;
  onPulsed: () => void;
}

function DirectionSpinner({ direction, pulse, onPulsed }: SpinnerProps) {
  return (
    <span
      key={pulse?.key}
      className={styles.spinPulse}
      data-pulsing={pulse !== null}
      data-testid="direction"
      style={
        { animationDelay: `${pulse?.delay ?? 0}ms`, animationDuration: `${SPIN_MS}ms`, '--roll': `${direction * 40}deg` } as CSSProperties
      }
      onAnimationEnd={e => e.target === e.currentTarget && onPulsed()}
    >
      <span
        className={styles.direction}
        data-direction={direction}
        role="img"
        aria-label={direction === 1 ? 'Play goes clockwise' : 'Play goes counter-clockwise'}
      >
        <svg viewBox="0 0 24 24">
          <path d="M12 4A8 8 0 1 1 5.07 8" />
          <path d="M5.85 12.43L5.07 8L0.84 9.54" />
        </svg>
      </span>
    </span>
  );
}

const BURST =
  '56,4 61,22 74,18 76,30 93,32 79,46 92,55 80,62 86,77 69,74 65,86 54,80 44,98 38,81 25,83 27,68 10,67 18,55 10,45 22,39 12,22 31,26 34,11 45,17';

function CatchBurst() {
  return (
    <svg viewBox="0 0 104 104" aria-hidden="true">
      <pattern id="catch-dots" width="6" height="6" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1.8" />
      </pattern>
      <polygon points={BURST} transform="translate(7 7)" fill="url(#catch-dots)" />
      <polygon points={BURST} />
      <text x="50" y="52">
        !
      </text>
    </svg>
  );
}

function clockPosition(index: number, count: number): CSSProperties {
  const { x, y } = seatPosition(index, count);
  return { '--x': `${x}%`, '--y': `${y}%` } as CSSProperties;
}

export function Table({ room, actions, muted, onToggleMute }: Props) {
  const game = room.game!;
  const [pendingWild, setPendingWild] = useState<number | null>(null);
  const cancelWild = useCallback(() => setPendingWild(null), []);
  const seatCount = room.seats.length;
  const others = Array.from({ length: seatCount - 1 }, (_, k) => (room.you + 1 + k) % seatCount);
  const {
    refs,
    rememberClick,
    turn,
    flight,
    endFlight,
    drawFlights,
    endDrawFlight,
    reveal,
    endReveal,
    skip,
    endSkip,
    shout,
    endShout,
    drawShout,
    endDrawShout,
    spin,
    endSpin,
    landing,
  } = useTableAnimations(game, room.you);
  const myTurn = turn === room.you && game.turn === room.you;
  const hand = game.hand.slice(0, game.hand.length - landing(room.you));
  if (pendingWild !== null && !myTurn) setPendingWild(null);

  const pileCard = flight ? flight.under : game.top;

  const turnText = () => {
    if (game.winner !== null) return '';
    if (skip) return skip.seat === room.you ? "You're skipped" : `${room.seats[skip.seat].name} is skipped`;
    if (turn === null) return 'Dealing…';
    return turn === room.you ? 'Your turn' : `${room.seats[turn].name}'s turn`;
  };

  const play = (card: CardData, from: DOMRect) => {
    rememberClick(card.id, from);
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
      <button className={`${styles.mute} ${styles.leave}`} aria-label="Leave" onClick={leaveRoom}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M14 4H7a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h7" />
          <path d="M11 12h10M18 9l3 3-3 3" />
        </svg>
      </button>
      <section className={styles.opponents}>
        {others.map((seatIndex, i) => {
          const seat = room.seats[seatIndex];
          const active = turn === seatIndex && game.winner === null;
          return (
            <div
              key={seatIndex}
              ref={el => {
                refs.seats.current[seatIndex] = el;
              }}
              className={styles.seat}
              data-active={active}
              data-offline={!seat.connected}
              style={clockPosition(i, others.length)}
            >
              <span className={styles.seatName}>
                {seat.bot || seat.takenOver ? '🤖 ' : ''}
                {seatIndex === room.hostSeat ? '👑 ' : ''}
                {seat.name}
              </span>
              <CardFan count={game.counts[seatIndex] - landing(seatIndex)} />
              {game.turn === seatIndex && room.turnMsLeft !== null && (
                <TurnBar key={room.turnEndsAt} msLeft={room.turnMsLeft} turnMs={room.turnMs} waiting={turn !== game.turn} />
              )}
              {skip?.seat === seatIndex && <SkipPulse key={skip.key} delay={skip.delay} onDone={endSkip} />}
              {shout?.seat === seatIndex && <ShoutBalloon key={shout.key} mark={shout.mark} onDone={endShout} />}
            </div>
          );
        })}
      </section>

      <section className={styles.center}>
        <DirectionSpinner direction={game.direction} pulse={spin} onPulsed={endSpin} />
        <div className={styles.piles}>
          <div className={styles.drawPile}>
            <button
              ref={refs.drawPile}
              className={styles.pile}
              aria-label="Draw a card"
              disabled={!game.canDraw || !myTurn}
              onClick={() => actions.move({ type: 'draw' })}
            >
              <Card card={null} />
            </button>
            {drawShout && <ShoutBalloon key={drawShout.key} mark={drawShout.mark} delay={drawShout.delay} onDone={endDrawShout} />}
          </div>
          <div
            ref={refs.pile}
            data-testid="discard"
            style={{ rotate: game.winner !== null && !flight ? `${WINNING_TILT_DEG}deg` : undefined }}
            role="img"
            aria-label={`Discard pile: ${cardLabel(pileCard)}`}
          >
            <Card card={pileCard} />
          </div>
          {reveal && <ColorReveal key={reveal.key} color={reveal.color} delay={reveal.delay} onDone={endReveal} />}
        </div>
        <div className={styles.status}>
          <span className={styles.pill}>
            <span className={styles.dot} data-color={game.color} />
            {game.color}
          </span>
        </div>
        <p className={styles.lastAction} data-testid="last-action" aria-live="polite">
          {game.lastAction ? describeAction(game.lastAction, room.seats) : ' '}
        </p>
      </section>

      <section ref={refs.me} className={styles.me}>
        {skip?.seat === room.you && <SkipPulse key={skip.key} delay={skip.delay} onDone={endSkip} />}
        {shout?.seat === room.you && <ShoutBalloon key={shout.key} mark={shout.mark} onDone={endShout} />}
        {room.seats[room.you]?.takenOver && room.phase === 'playing' && (
          <p className={styles.banner}>
            A bot is playing for you.{' '}
            <button className="primary" onClick={actions.resume}>
              I'm back
            </button>
          </p>
        )}
        <div className={styles.turnLine}>
          <span>{turnText()}</span>
          <span className={styles.count}>
            {hand.length} {hand.length === 1 ? 'card' : 'cards'}
          </span>
        </div>
        {game.turn === room.you && room.turnMsLeft !== null && (
          <TurnBar key={room.turnEndsAt} msLeft={room.turnMsLeft} turnMs={room.turnMs} waiting={turn !== game.turn} />
        )}
        <div ref={refs.actions} className={styles.actions}>
          {game.canPass && <button onClick={() => actions.move({ type: 'pass' })}>Keep card</button>}
        </div>
        <Hand ref={refs.hand} view={{ ...game, hand }} myTurn={myTurn} onPlay={play} />
      </section>

      {game.canCallLast && (
        <button className={`${styles.corner} ${styles.lastCard}`} aria-label="Last card" onClick={() => actions.move({ type: 'callLast' })}>
          <Card card={null} />
          <span className={styles.lastCardBalloon} />
        </button>
      )}
      {game.canCatch && (
        <button className={`${styles.corner} ${styles.catch}`} aria-label="Catch" onClick={() => actions.move({ type: 'catch' })}>
          <CatchBurst />
        </button>
      )}

      <div ref={refs.frame} className={styles.turnFrame} aria-hidden="true" />
      {drawFlights.map(f => (
        <FlyingCard key={f.key} card={null} from={f.from} to={f.to} delay={f.delay} onDone={() => endDrawFlight(f.key)} />
      ))}
      {flight && (
        <FlyingCard
          key={flight.card.id}
          card={flight.card}
          from={flight.from}
          to={flight.to}
          tilt={game.winner !== null ? WINNING_TILT_DEG : 0}
          onDone={endFlight}
        />
      )}
      {pendingWild !== null && <ColorPicker onPick={pickColor} onCancel={cancelWild} />}
      {room.phase === 'finished' && <RoundOver room={room} onPlayAgain={actions.start} />}
    </main>
  );
}

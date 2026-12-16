import type { Card as CardData, Color, GameView, Move, RoomView } from '@lastcard/shared';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Card } from './Card';
import { cardLabel } from './cardLabel';
import { ColorPicker } from './ColorPicker';
import { describeAction } from './describeAction';
import { centredRect, drawsToAnimate, playToAnimate, revealedColor, shoutToShow, skippedSeat, type Shout } from './tableEvents';
import { ColorReveal } from './ColorReveal';
import { FlyingCard } from './FlyingCard';
import { FLIGHT_MS } from './timing';
import { Hand } from './Hand';
import { leaveRoom, socket } from './socket';
import { RoundOver } from './RoundOver';
import { seatPosition } from './seatLayout';
import { ShoutBalloon } from './ShoutBalloon';
import { SkipPulse } from './SkipPulse';
import styles from './Table.module.css';
import { TurnBar } from './TurnBar';

interface Props {
  room: RoomView;
  actions: { move: (move: Move) => void; start: () => void };
  muted: boolean;
  onToggleMute: () => void;
}

interface ActiveFlight {
  card: CardData;
  under: CardData;
  from: DOMRect;
  to: DOMRect;
}
interface Reveal {
  key: number;
  color: Color;
  delay: number;
}
interface DrawFlight {
  key: number;
  from: DOMRect;
  to: DOMRect;
  delay: number;
}
interface SkipHold {
  key: number;
  seat: number;
  delay: number;
}
interface ShoutShown extends Shout {
  key: number;
}
interface DrawShout {
  key: number;
  mark: string;
  delay: number;
}

const DRAW_GAP_MS = 120;
const FAN_CARD_RATIO = 0.28;

const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function fanAngle(index: number, count: number): CSSProperties {
  const step = count > 1 ? Math.min(10, 70 / (count - 1)) : 0;
  return { '--a': `${(index - (count - 1) / 2) * step}deg` } as CSSProperties;
}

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

function DirectionSpinner({ direction }: { direction: 1 | -1 }) {
  return (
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
  );
}

const HAND_FRAME_INSET = 12;

function playArea(actions: HTMLElement | null, hand: HTMLElement | null): DOMRect | undefined {
  if (!actions || !hand) return undefined;
  const top = actions.getBoundingClientRect().top;
  const box = hand.getBoundingClientRect();
  return new DOMRect(box.left + HAND_FRAME_INSET, top, box.width - 2 * HAND_FRAME_INSET, box.bottom - top - HAND_FRAME_INSET / 2);
}

function placeFrame(frame: HTMLElement, target: DOMRect | null): void {
  if (!target) {
    frame.style.opacity = '0';
    return;
  }
  const appearing = frame.style.opacity !== '1';
  if (appearing) frame.style.transition = 'none';
  Object.assign(frame.style, {
    opacity: '1',
    left: `${target.left}px`,
    top: `${target.top}px`,
    width: `${target.width}px`,
    height: `${target.height}px`,
  });
  if (appearing) {
    void frame.offsetWidth;
    frame.style.transition = '';
  }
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
  const [flight, setFlight] = useState<ActiveFlight | null>(null);
  const previousGame = useRef<GameView | null>(null);
  const lastClick = useRef<{ cardId: number; rect: DOMRect } | null>(null);
  const seatRefs = useRef<Record<number, HTMLElement | null>>({});
  const meRef = useRef<HTMLElement>(null);
  const pileRef = useRef<HTMLDivElement>(null);
  const drawPileRef = useRef<HTMLButtonElement>(null);
  const handRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const endFlight = useCallback(() => setFlight(null), []);
  const [drawFlights, setDrawFlights] = useState<DrawFlight[]>([]);
  const nextKey = useRef(0);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const endReveal = useCallback(() => setReveal(null), []);
  const endDrawFlight = (key: number) => setDrawFlights(current => current.filter(f => f.key !== key));
  const [skip, setSkip] = useState<SkipHold | null>(null);
  const endSkip = useCallback(() => setSkip(null), []);
  const [shout, setShout] = useState<ShoutShown | null>(null);
  const endShout = useCallback(() => setShout(null), []);
  const [drawShout, setDrawShout] = useState<DrawShout | null>(null);
  const endDrawShout = useCallback(() => setDrawShout(null), []);
  const turn = skip ? skip.seat : game.turn;
  const myTurn = game.turn === room.you && !skip;

  useEffect(() => {
    const forgetPreviousGame = () => {
      previousGame.current = null;
    };
    socket.on('connect', forgetPreviousGame);
    return () => {
      socket.off('connect', forgetPreviousGame);
    };
  }, []);

  useLayoutEffect(() => {
    const previous = previousGame.current;
    previousGame.current = game;
    const next = playToAnimate(previous, game);
    const click = lastClick.current;
    const clicked = next && click?.cardId === next.card.id ? click.rect : null;
    lastClick.current = null;
    const pile = prefersReducedMotion() ? undefined : pileRef.current?.getBoundingClientRect();
    const seatEl = (seat: number) => (seat === room.you ? meRef.current : seatRefs.current[seat]);
    const startEl = next && seatEl(next.fromSeat);
    const playFlies = Boolean(next && previous && startEl && pile);
    if (next && previous && startEl && pile) {
      const from = clicked ?? centredRect(startEl.getBoundingClientRect(), pile.width);
      setFlight({ card: next.card, under: previous.top, from, to: pile });
    } else {
      setFlight(current => (current?.card.id === game.top.id ? current : null));
    }
    const color = revealedColor(previous, game, room.you);
    if (color) setReveal({ key: nextKey.current++, color, delay: playFlies ? FLIGHT_MS : 0 });
    const skipped = skippedSeat(previous, game);
    setSkip(skipped === null ? null : { key: nextKey.current++, seat: skipped, delay: playFlies ? FLIGHT_MS : 0 });
    const shouted = shoutToShow(previous, game);
    if (shouted) setShout({ ...shouted, key: nextKey.current++ });
    const draws = drawsToAnimate(previous, game);
    const mostDrawn = Math.max(0, ...draws.map(d => d.count));
    if (mostDrawn > 1) setDrawShout({ key: nextKey.current++, mark: `+${mostDrawn}`, delay: playFlies ? FLIGHT_MS : 0 });
    const drawPile = drawPileRef.current?.getBoundingClientRect();
    if (!pile || !drawPile) return;
    const added = draws.flatMap(({ seat, count }) => {
      const target = seatEl(seat);
      if (!target) return [];
      const width = seat === room.you ? pile.width : pile.width * FAN_CARD_RATIO;
      const to = centredRect(target.getBoundingClientRect(), width);
      return Array.from({ length: count }, (_, i) => ({
        key: nextKey.current++,
        from: drawPile,
        to,
        delay: (playFlies ? FLIGHT_MS : 0) + i * DRAW_GAP_MS,
      }));
    });
    if (added.length > 0) setDrawFlights(current => [...current, ...added]);
  }, [game, room.you]);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const place = () => {
      const target = turn === room.you ? playArea(actionsRef.current, handRef.current) : seatRefs.current[turn]?.getBoundingClientRect();
      placeFrame(frame, game.winner === null ? (target ?? null) : null);
    };
    place();
    addEventListener('resize', place);
    return () => removeEventListener('resize', place);
  }, [game, turn, room.you]);

  const pileCard = flight ? flight.under : game.top;

  const turnText = () => {
    if (game.winner !== null) return '';
    if (skip) return skip.seat === room.you ? "You're skipped" : `${room.seats[skip.seat].name} is skipped`;
    return myTurn ? 'Your turn' : `${room.seats[turn].name}'s turn`;
  };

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
          const active = turn === seatIndex && game.winner === null;
          return (
            <div
              key={seatIndex}
              ref={el => {
                seatRefs.current[seatIndex] = el;
              }}
              className={styles.seat}
              data-active={active}
              data-offline={!seat.connected}
              style={clockPosition(i, others.length)}
            >
              <span className={styles.seatName}>
                {seat.bot || seat.takenOver ? '🤖 ' : ''}
                {seat.name}
              </span>
              <CardFan count={game.counts[seatIndex]} />
              {active && !skip && room.turnMsLeft !== null && <TurnBar key={room.turnEndsAt} msLeft={room.turnMsLeft} />}
              {skip?.seat === seatIndex && <SkipPulse key={skip.key} delay={skip.delay} onDone={endSkip} />}
              {shout?.seat === seatIndex && <ShoutBalloon key={shout.key} mark={shout.mark} onDone={endShout} />}
            </div>
          );
        })}
      </section>

      <section className={styles.center}>
        <DirectionSpinner direction={game.direction} />
        <div className={styles.piles}>
          <div className={styles.drawPile}>
            <button
              ref={drawPileRef}
              className={styles.pile}
              aria-label="Draw a card"
              disabled={!game.canDraw || skip !== null}
              onClick={() => actions.move({ type: 'draw' })}
            >
              <Card card={null} />
            </button>
            {drawShout && <ShoutBalloon key={drawShout.key} mark={drawShout.mark} delay={drawShout.delay} onDone={endDrawShout} />}
          </div>
          <div ref={pileRef} data-testid="discard" role="img" aria-label={`Discard pile: ${cardLabel(pileCard)}`}>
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

      <section ref={meRef} className={styles.me}>
        {skip?.seat === room.you && <SkipPulse key={skip.key} delay={skip.delay} onDone={endSkip} />}
        {shout?.seat === room.you && <ShoutBalloon key={shout.key} mark={shout.mark} onDone={endShout} />}
        {room.seats[room.you]?.takenOver && room.phase === 'playing' && (
          <p className={styles.banner}>A bot is playing for you until the next round.</p>
        )}
        <div className={styles.turnLine}>
          <span>{turnText()}</span>
          <span className={styles.count}>
            {game.hand.length} {game.hand.length === 1 ? 'card' : 'cards'}
          </span>
          <button className={styles.leave} onClick={leaveRoom}>
            Leave
          </button>
        </div>
        {myTurn && room.turnMsLeft !== null && <TurnBar key={room.turnEndsAt} msLeft={room.turnMsLeft} />}
        <div ref={actionsRef} className={styles.actions}>
          {game.canPass && <button onClick={() => actions.move({ type: 'pass' })}>Keep card</button>}
          {game.canCallLast && (
            <button className="primary" onClick={() => actions.move({ type: 'callLast' })}>
              LAST CARD!
            </button>
          )}
          {game.canCatch && (
            <button className={styles.catch} onClick={() => actions.move({ type: 'catch' })}>
              <span className={styles.catchMark} aria-hidden="true">
                !
              </span>
              Catch!
            </button>
          )}
        </div>
        <Hand ref={handRef} view={game} myTurn={myTurn} onPlay={play} />
      </section>

      <div ref={frameRef} className={styles.turnFrame} aria-hidden="true" />
      {drawFlights.map(f => (
        <FlyingCard key={f.key} card={null} from={f.from} to={f.to} delay={f.delay} onDone={() => endDrawFlight(f.key)} />
      ))}
      {flight && <FlyingCard key={flight.card.id} card={flight.card} from={flight.from} to={flight.to} onDone={endFlight} />}
      {pendingWild !== null && <ColorPicker onPick={pickColor} onCancel={cancelWild} />}
      {room.phase === 'finished' && <RoundOver room={room} onPlayAgain={actions.start} />}
    </main>
  );
}

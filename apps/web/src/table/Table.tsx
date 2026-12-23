import { HANDS_FLIGHT_MS, isChaotic, SPIN_MS, type Card as CardData, type Color, type Move, type RoomView } from '@lastcard/shared';
import { useCallback, useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { ActionLog } from './ActionLog';
import { CatchIcon } from './CatchIcon';
import { ChallengeIcon } from './ChallengeIcon';
import { LastCardIcon } from './LastCardIcon';
import { HouseRulesButton } from './HouseRulesButton';
import { JumpInButton } from './JumpInButton';
import { LeaveButton } from './LeaveButton';
import { Card, TRAP } from '../cards/Card';
import { cardLabel } from '../cards/cardLabel';
import { ColorPicker } from './ColorPicker';
import { Blast } from './effects/Blast';
import { Splash } from './effects/Splash';
import { ChallengeReaction } from './effects/ChallengeReaction';
import { ColorReveal } from './effects/ColorReveal';
import { FlyingCard } from './effects/FlyingCard';
import { TrapShout } from './effects/TrapShout';
import { OpponentSeat } from './OpponentSeat';
import { PlayerHand } from './PlayerHand';
import { RoundOver } from './RoundOver';
import { seatPosition } from './seatLayout';
import { ShoutBalloon, StackTotal } from './effects/ShoutBalloon';
import { SkipPulse } from './effects/SkipPulse';
import styles from './Table.module.css';
import { TurnBar } from './TurnBar';
import { useJumpInOpen } from './useJumpInOpen';
import { useTableAnimations } from './useTableAnimations';

interface Props {
  room: RoomView;
  actions: { move: (move: Move) => void; start: () => void; resume: () => void };
  muted: boolean;
  onToggleMute: () => void;
  onLeave: () => void;
}

const WINNING_TILT_DEG = 10;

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

const SWAP_BEFORE_TIMEOUT_MS = 300;

function clockPosition(index: number, count: number): CSSProperties {
  const { x, y } = seatPosition(index, count);
  return { '--x': `${x}%`, '--y': `${y}%` } as CSSProperties;
}

export function Table({ room, actions, muted, onToggleMute, onLeave }: Props) {
  const game = room.game!;
  const [pendingWild, setPendingWild] = useState<number | null>(null);
  const cancelWild = useCallback(() => setPendingWild(null), []);
  const [pendingSwap, setPendingSwap] = useState<number | null>(null);
  const jumpInOpen = useJumpInOpen(game.jumpIn.length > 0 ? room.jumpInMsLeft : null, game.top.id);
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
    handFlights,
    endHandFlight,
    handsBefore,
    reveal,
    endReveal,
    skip,
    endSkip,
    shout,
    endShout,
    drawShout,
    endDrawShout,
    trapShout,
    endTrapShout,
    trapArmed,
    spin,
    endSpin,
    blast,
    endBlast,
    splash,
    endSplash,
    color,
    blastShouts,
    endBlastShout,
    reaction,
    endReaction,
    landing,
  } = useTableAnimations(game, room.you);
  const myTurn = turn === room.you && game.turn === room.you;
  const hand = handsBefore?.hand ?? game.hand.slice(0, game.hand.length - landing(room.you));
  const counts = handsBefore?.counts ?? game.counts;
  if (pendingWild !== null && !myTurn) setPendingWild(null);
  if (pendingSwap !== null && !myTurn) setPendingSwap(null);

  useEffect(() => {
    if (pendingSwap === null) return;
    const cancel = (e: KeyboardEvent) => e.key === 'Escape' && setPendingSwap(null);
    addEventListener('keydown', cancel);
    return () => removeEventListener('keydown', cancel);
  }, [pendingSwap]);

  const swapWithFewest = useEffectEvent((cardId: number) => {
    const fewestCards = others.reduce((best, seat) => (game.counts[seat] < game.counts[best] ? seat : best));
    actions.move({ type: 'play', cardId, swapWith: fewestCards });
    setPendingSwap(null);
  });

  const turnDeadline = useRef<number | null>(null);
  useEffect(() => {
    turnDeadline.current = room.turnMsLeft === null ? null : Date.now() + room.turnMsLeft;
  }, [room.turnMsLeft]);

  useEffect(() => {
    if (pendingSwap === null || turnDeadline.current === null) return;
    const timer = setTimeout(() => swapWithFewest(pendingSwap), Math.max(0, turnDeadline.current - Date.now() - SWAP_BEFORE_TIMEOUT_MS));
    return () => clearTimeout(timer);
  }, [pendingSwap]);

  const pileCard = flight ? flight.under : game.top;
  const pilePainted = color === null || flight?.underPainted;
  const traps = game.traps + (trapArmed ? 1 : 0) - (flight?.card.kind === 'trap' ? 1 : 0);

  const turnText = () => {
    if (game.winner !== null) return '';
    if (skip) return skip.seat === room.you ? "You're skipped" : `${room.seats[skip.seat].name} is skipped`;
    if (turn === null) return 'Dealing…';
    if (pendingSwap !== null) return 'Pick a player to swap hands with';
    if (turn === room.you && game.pendingDraw > 0)
      return game.playable.length > 0
        ? `Stack a ${game.top.kind === 'wild4' ? '+4' : '+2'} or draw ${game.pendingDraw}`
        : `Draw ${game.pendingDraw}`;
    return turn === room.you ? 'Your turn' : `${room.seats[turn].name}'s turn`;
  };

  const play = (card: CardData, from: DOMRect) => {
    rememberClick(card.id, from);
    if (card.kind === 'swap') return setPendingSwap(current => (current === card.id ? null : card.id));
    setPendingSwap(null);
    if (card.color || isChaotic(card)) actions.move({ type: 'play', cardId: card.id });
    else setPendingWild(card.id);
  };
  const pickColor = (chosenColor: Color) => {
    if (pendingWild !== null) actions.move({ type: 'play', cardId: pendingWild, chosenColor });
    setPendingWild(null);
  };

  return (
    <main className={styles.table}>
      <button className={styles.mute} aria-label="Mute sound" aria-keyshortcuts="M" aria-pressed={muted} onClick={onToggleMute}>
        {muted ? '🔇' : '🔊'}
      </button>
      <LeaveButton onClick={onLeave} confirmShortcut />
      <HouseRulesButton rules={room.rules} />
      <section className={styles.opponents} data-arrows={pendingSwap === null ? undefined : true}>
        {others.map((seatIndex, i) => {
          const seat = room.seats[seatIndex];
          const active = turn === seatIndex && game.winner === null;
          return (
            <OpponentSeat
              key={seatIndex}
              ref={el => {
                refs.seats.current[seatIndex] = el;
              }}
              seat={seat}
              host={seatIndex === room.hostSeat}
              count={counts[seatIndex] - landing(seatIndex)}
              active={active}
              style={clockPosition(i, others.length)}
              onPick={
                pendingSwap === null
                  ? undefined
                  : () => {
                      actions.move({ type: 'play', cardId: pendingSwap, swapWith: seatIndex });
                      setPendingSwap(null);
                    }
              }
              timer={
                game.turn === seatIndex &&
                room.turnMsLeft !== null && (
                  <TurnBar key={room.turnEndsAt} msLeft={room.turnMsLeft} turnMs={room.turnMs} waiting={turn !== game.turn} />
                )
              }
            >
              {skip?.seat === seatIndex && <SkipPulse key={skip.key} delay={skip.delay} onDone={endSkip} />}
              {shout?.seat === seatIndex && <ShoutBalloon key={shout.key} mark={shout.mark} onDone={endShout} />}
              {trapShout?.seat === seatIndex && (
                <TrapShout key={trapShout.key} count={trapShout.count} delay={trapShout.delay} onDone={endTrapShout} />
              )}
              {blastShouts
                .filter(s => s.seat === seatIndex)
                .map(s => (
                  <ShoutBalloon key={s.key} mark={s.mark} delay={s.delay} onDone={() => endBlastShout(s.key)} />
                ))}
              {reaction?.seat === seatIndex && (
                <ChallengeReaction key={reaction.key} bluff={reaction.bluff} delay={reaction.delay} onDone={endReaction} />
              )}
            </OpponentSeat>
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
              aria-keyshortcuts="Shift"
              aria-label={`${game.pendingDraw > 0 ? `Draw ${game.pendingDraw} cards` : 'Draw a card'}${traps > 0 ? ', a trap is set' : ''}`}
              disabled={!game.canDraw || !myTurn}
              onClick={() => actions.move({ type: 'draw' })}
            >
              <Card card={null} />
            </button>
            {traps > 0 && (
              <span className={styles.trap} data-testid="trap" aria-hidden="true">
                {TRAP}
                {traps > 1 && <span className={styles.trapCount}>×{traps}</span>}
              </span>
            )}
            {game.pendingDraw > 0 && <StackTotal key={game.pendingDraw} total={game.pendingDraw} />}
            {drawShout && <ShoutBalloon key={drawShout.key} mark={drawShout.mark} delay={drawShout.delay} onDone={endDrawShout} />}
          </div>
          <div
            ref={refs.pile}
            className={styles.discard}
            data-testid="discard"
            style={{ rotate: game.winner !== null && !flight ? `${WINNING_TILT_DEG}deg` : undefined }}
            role="img"
            aria-label={`Discard pile: ${cardLabel(pileCard)}`}
          >
            <Card card={pileCard} painted={pilePainted} />
            {blast && <Blast key={blast.key} delay={blast.delay} onDone={endBlast} />}
            {splash && <Splash key={splash.key} delay={splash.delay} onDone={endSplash} />}
          </div>
          {jumpInOpen && (
            <JumpInButton
              key={game.top.id}
              card={game.top}
              msLeft={room.jumpInMsLeft!}
              onJump={() => actions.move({ type: 'jumpIn', cardId: game.jumpIn[0] })}
            />
          )}
          {reveal && <ColorReveal key={reveal.key} color={reveal.color} delay={reveal.delay} onDone={endReveal} />}
        </div>
        <div className={styles.status}>
          <span className={styles.pill}>
            <span className={styles.dot} data-color={color ?? 'white'} />
            {color ?? 'white'}
          </span>
        </div>
        <ActionLog action={game.lastAction} counts={game.counts} seats={room.seats} />
      </section>

      <section ref={refs.me} className={styles.me} data-arrows={pendingSwap === null ? true : undefined}>
        {skip?.seat === room.you && <SkipPulse key={skip.key} delay={skip.delay} onDone={endSkip} />}
        {shout?.seat === room.you && <ShoutBalloon key={shout.key} mark={shout.mark} onDone={endShout} />}
        {trapShout?.seat === room.you && (
          <TrapShout key={trapShout.key} count={trapShout.count} delay={trapShout.delay} onDone={endTrapShout} />
        )}
        {blastShouts
          .filter(s => s.seat === room.you)
          .map(s => (
            <ShoutBalloon key={s.key} mark={s.mark} delay={s.delay} onDone={() => endBlastShout(s.key)} />
          ))}
        {reaction?.seat === room.you && (
          <ChallengeReaction key={reaction.key} bluff={reaction.bluff} delay={reaction.delay} onDone={endReaction} />
        )}
        {room.seats[room.you]?.takenOver && room.phase === 'playing' && (
          <p className={styles.banner}>
            A bot is playing for you.{' '}
            <button className="primary" onClick={actions.resume}>
              I'm back
            </button>
          </p>
        )}
        <PlayerHand
          view={{ ...game, hand, jumpIn: jumpInOpen ? game.jumpIn : [] }}
          myTurn={myTurn}
          turnText={turnText()}
          timer={
            game.turn === room.you &&
            room.turnMsLeft !== null && (
              <TurnBar key={room.turnEndsAt} msLeft={room.turnMsLeft} turnMs={room.turnMs} waiting={turn !== game.turn} />
            )
          }
          onPlay={play}
          onKeep={() => actions.move({ type: game.canPass ? 'pass' : 'draw' })}
          actionsRef={refs.actions}
          handRef={refs.hand}
        />
      </section>

      {game.canCallLast && (
        <button
          className={`${styles.corner} ${styles.lastCard}`}
          aria-label="Last card"
          aria-keyshortcuts="Z"
          onClick={() => actions.move({ type: 'callLast' })}
        >
          <LastCardIcon />
        </button>
      )}
      {game.canChallenge && (
        <button
          className={`${styles.corner} ${styles.challenge}`}
          aria-label="Challenge"
          aria-keyshortcuts="X"
          onClick={() => actions.move({ type: 'challenge' })}
        >
          <ChallengeIcon />
        </button>
      )}
      {game.canCatch && (
        <button
          className={`${styles.corner} ${styles.catch}`}
          aria-label="Catch"
          aria-keyshortcuts="C"
          onClick={() => actions.move({ type: 'catch' })}
        >
          <CatchIcon />
        </button>
      )}

      <div ref={refs.frame} className={styles.turnFrame} aria-hidden="true" />
      {drawFlights.map(f => (
        <FlyingCard key={f.key} card={null} from={f.from} to={f.to} delay={f.delay} onDone={() => endDrawFlight(f.key)} />
      ))}
      {handFlights.map(f => (
        <FlyingCard
          key={f.key}
          card={null}
          from={f.from}
          to={f.to}
          delay={f.delay}
          duration={HANDS_FLIGHT_MS}
          onDone={() => endHandFlight(f.key)}
        />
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
      {room.phase === 'finished' && <RoundOver room={room} onPlayAgain={() => actions.start()} onLeave={onLeave} />}
    </main>
  );
}

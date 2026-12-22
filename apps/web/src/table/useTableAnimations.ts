import { DEAL_GAP_MS, DRAW_GAP_MS, HAND_SIZE, isChaotic, timeline, type Card, type Color, type GameView } from '@lastcard/shared';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  centredRect,
  challengeOutcome,
  drawsToAnimate,
  handsToMove,
  momentOf,
  playToAnimate,
  revealedColor,
  shoutToShow,
  skippedSeat,
  type Shout,
} from './tableEvents';
import { useForgetOnReconnect } from '../connection/useForgetOnReconnect';

interface PlayFlight {
  card: Card;
  under: Card;
  from: DOMRect;
  to: DOMRect;
}
interface DrawFlight {
  key: number;
  seat: number;
  from: DOMRect;
  to: DOMRect;
  delay: number;
}
interface HandsBefore {
  key: number;
  counts: number[];
  hand: Card[];
  ms: number;
}
interface Reveal {
  key: number;
  color: Color;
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
interface Reaction {
  key: number;
  seat: number;
  bluff: boolean;
  delay: number;
}
interface Spin {
  key: number;
  delay: number;
}
type Blast = Spin;
interface TrapShouted {
  key: number;
  seat: number;
  count: number;
  delay: number;
}
interface BlastShout extends DrawShout {
  seat: number;
}
interface HeldTurn {
  key: number;
  seat: number | null;
  ms: number;
  onVictim?: { seat: number; ms: number };
}

const FAN_CARD_RATIO = 0.28;
const MOVED_CARDS_SHOWN = 6;
const MOVED_CARD_GAP_MS = 40;
const HAND_FRAME_INSET = 12;

const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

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

export function useTableAnimations(game: GameView, you: number) {
  const previousGame = useRef<GameView | null>(null);
  const lastClick = useRef<{ cardId: number; rect: DOMRect } | null>(null);
  const nextKey = useRef(0);
  const seatRefs = useRef<Record<number, HTMLElement | null>>({});
  const meRef = useRef<HTMLElement>(null);
  const pileRef = useRef<HTMLDivElement>(null);
  const drawPileRef = useRef<HTMLButtonElement>(null);
  const handRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  const [flight, setFlight] = useState<PlayFlight | null>(null);
  const endFlight = useCallback(() => setFlight(null), []);
  const [drawFlights, setDrawFlights] = useState<DrawFlight[]>([]);
  const endDrawFlight = (key: number) => setDrawFlights(current => current.filter(f => f.key !== key));
  const [handFlights, setHandFlights] = useState<DrawFlight[]>([]);
  const endHandFlight = (key: number) => setHandFlights(current => current.filter(f => f.key !== key));
  const [handsBefore, setHandsBefore] = useState<HandsBefore | null>(null);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const endReveal = useCallback(() => setReveal(null), []);
  const [skip, setSkip] = useState<SkipHold | null>(null);
  const endSkip = useCallback(() => setSkip(null), []);
  const [shout, setShout] = useState<ShoutShown | null>(null);
  const endShout = useCallback(() => setShout(null), []);
  const [drawShout, setDrawShout] = useState<DrawShout | null>(null);
  const endDrawShout = useCallback(() => setDrawShout(null), []);
  const [reaction, setReaction] = useState<Reaction | null>(null);
  const endReaction = useCallback(() => setReaction(null), []);
  const [spin, setSpin] = useState<Spin | null>(null);
  const endSpin = useCallback(() => setSpin(null), []);
  const [blast, setBlast] = useState<Blast | null>(null);
  const endBlast = useCallback(() => setBlast(null), []);
  const [trapShout, setTrapShout] = useState<TrapShouted | null>(null);
  const endTrapShout = useCallback(() => setTrapShout(null), []);
  const [armed, setArmed] = useState<{ ms: number } | null>(null);
  const [blastShouts, setBlastShouts] = useState<BlastShout[]>([]);
  const endBlastShout = (key: number) => setBlastShouts(current => current.filter(s => s.key !== key));
  const [held, setHeld] = useState<HeldTurn | null>(null);
  const turn = skip ? skip.seat : held ? held.seat : game.turn;
  const landing = (seat: number) => drawFlights.filter(f => f.seat === seat).length;

  useEffect(() => {
    if (!handsBefore) return;
    const timer = setTimeout(() => setHandsBefore(null), handsBefore.ms);
    return () => clearTimeout(timer);
  }, [handsBefore]);

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(null), armed.ms);
    return () => clearTimeout(timer);
  }, [armed]);

  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(() => setHeld(held.onVictim ? { key: held.key, ...held.onVictim } : null), held.ms);
    return () => clearTimeout(timer);
  }, [held]);

  const rememberClick = (cardId: number, rect: DOMRect) => {
    lastClick.current = { cardId, rect };
  };

  useForgetOnReconnect(previousGame);

  useLayoutEffect(() => {
    const previous = previousGame.current;
    previousGame.current = game;
    const moment = momentOf(previous, game, you);
    const times = moment ? timeline(moment) : null;
    const next = playToAnimate(previous, game);
    const click = lastClick.current;
    const clicked = next && click?.cardId === next.card.id ? click.rect : null;
    lastClick.current = null;
    const pile = prefersReducedMotion() ? undefined : pileRef.current?.getBoundingClientRect();
    const seatEl = (seat: number) => (seat === you ? meRef.current : seatRefs.current[seat]);
    const startEl = next && seatEl(next.fromSeat);
    const landsOn = next?.card.kind === 'trap' ? drawPileRef.current?.getBoundingClientRect() : pile;
    if (next && previous && startEl && pile && landsOn) {
      const from = clicked ?? centredRect(startEl.getBoundingClientRect(), pile.width);
      setFlight({ card: next.card, under: previous.top, from, to: landsOn });
    } else {
      setFlight(current => (current && (current.card.id === game.top.id || isChaotic(current.card)) ? current : null));
    }
    const color = revealedColor(previous, game, you);
    if (color && times?.revealAt != null) setReveal({ key: nextKey.current++, color, delay: times.revealAt });
    const skipped = skippedSeat(previous, game);
    setSkip(skipped === null || times?.skipAt == null ? null : { key: nextKey.current++, seat: skipped, delay: times.skipAt });
    if (times?.spinAt != null) setSpin({ key: nextKey.current++, delay: times.spinAt });
    if (times?.blastAt != null && game.winner === null) {
      const delay = times.blastAt;
      setBlast({ key: nextKey.current++, delay });
      setBlastShouts(
        (game.lastAction?.blast ?? []).flatMap((count, seat) =>
          count > 0 ? [{ key: nextKey.current++, seat, mark: `+${count}`, delay }] : [],
        ),
      );
    }
    const shouted = shoutToShow(previous, game);
    if (shouted) setShout({ ...shouted, key: nextKey.current++ });
    const outcome = challengeOutcome(previous, game);
    if (outcome && times?.resultAt != null) setReaction({ ...outcome, key: nextKey.current++, delay: times.resultAt });
    const dealing = moment?.type === 'deal';
    const draws = dealing ? [] : drawsToAnimate(previous, game);
    const mostDrawn = Math.max(0, ...draws.map(d => d.count));
    const trapped = moment?.trap ?? 0;
    if (mostDrawn - trapped > 1 && times?.drawShoutAt != null)
      setDrawShout({ key: nextKey.current++, mark: `+${mostDrawn - trapped}`, delay: times.drawShoutAt });
    if (times?.trapAt != null) {
      setTrapShout({ key: nextKey.current++, seat: game.lastAction!.sprung!, count: trapped, delay: times.trapAt });
      setArmed({ ms: times.trapAt });
    }
    if (dealing) setHeld({ key: nextKey.current++, seat: null, ms: times!.endsAt });
    else if (previous && previous.turn !== game.turn) {
      const victim = draws[0]?.seat;
      const onVictim = times?.victimAt != null && victim !== undefined ? { seat: victim, ms: times.endsAt - times.victimAt } : undefined;
      setHeld(times ? { key: nextKey.current++, seat: previous.turn, ms: times.victimAt ?? times.endsAt, onVictim } : null);
    }
    const drawPile = drawPileRef.current?.getBoundingClientRect();
    if (!pile || !drawPile) return;
    const seatRect = (seat: number) => {
      const width = seat === you ? pile.width : pile.width * FAN_CARD_RATIO;
      const el = seatEl(seat);
      return el ? centredRect(el.getBoundingClientRect(), width) : null;
    };
    const flightTo = (seat: number, delay: number): DrawFlight[] => {
      const to = seatRect(seat);
      return to ? [{ key: nextKey.current++, seat, from: drawPile, to, delay }] : [];
    };
    const moves = handsToMove(previous, game);
    if (moves.length > 0 && times?.handsAt != null) {
      const played = playToAnimate(previous, game)!.card.id;
      setHandsBefore({
        key: nextKey.current++,
        counts: previous!.counts.map((count, seat) => count - (seat === game.lastAction!.seat ? 1 : 0)),
        hand: previous!.hand.filter(c => c.id !== played),
        ms: times.endsAt + (MOVED_CARDS_SHOWN - 1) * MOVED_CARD_GAP_MS,
      });
      const flights = moves.flatMap(({ from, to, count }) => {
        const [start, end] = [seatRect(from), seatRect(to)];
        if (!start || !end) return [];
        return Array.from({ length: Math.min(count, MOVED_CARDS_SHOWN) }, (_, i) => ({
          key: nextKey.current++,
          seat: to,
          from: start,
          to: end,
          delay: times.handsAt! + i * MOVED_CARD_GAP_MS,
        }));
      });
      setHandFlights(current => [...current, ...flights]);
    }
    const seats = game.counts.length;
    const added = dealing
      ? Array.from({ length: seats * HAND_SIZE }, (_, i) => flightTo((you + 1 + i) % seats, i * DEAL_GAP_MS)).flat()
      : draws.flatMap(({ seat, count }) => {
          const normal = count - (seat === game.lastAction?.sprung ? trapped : 0);
          return Array.from({ length: count }, (_, i) =>
            flightTo(seat, i < normal ? (times?.drawsAt ?? 0) + i * DRAW_GAP_MS : times!.trapDrawsAt! + (i - normal) * DRAW_GAP_MS),
          ).flat();
        });
    if (added.length > 0) setDrawFlights(current => [...current, ...added]);
  }, [game, you]);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const place = () => {
      const target =
        turn === null
          ? null
          : turn === you
            ? playArea(actionsRef.current, handRef.current)
            : seatRefs.current[turn]?.getBoundingClientRect();
      placeFrame(frame, game.winner === null ? (target ?? null) : null);
    };
    place();
    addEventListener('resize', place);
    return () => removeEventListener('resize', place);
  }, [game, turn, you]);

  return {
    refs: { seats: seatRefs, me: meRef, pile: pileRef, drawPile: drawPileRef, hand: handRef, actions: actionsRef, frame: frameRef },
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
    trapArmed: armed !== null,
    spin,
    endSpin,
    blast,
    endBlast,
    blastShouts,
    endBlastShout,
    reaction,
    endReaction,
    landing,
  };
}

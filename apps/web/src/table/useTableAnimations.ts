import { isChaotic, type Card, type Color, type GameView } from '@lastcard/shared';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { planAnimations } from './animationPlan';
import { centredRect, type Shout } from './tableEvents';
import { useForgetOnReconnect } from '../connection/useForgetOnReconnect';

interface PlayFlight {
  card: Card;
  under: Card;
  underPainted: boolean;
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
const PAINTED_MS = 250;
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
  const [splash, setSplash] = useState<Spin | null>(null);
  const endSplash = useCallback(() => setSplash(null), []);
  const [unpainted, setUnpainted] = useState<{ color: Color | null; ms: number } | null>(null);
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
    if (!unpainted) return;
    const timer = setTimeout(() => setUnpainted(null), unpainted.ms);
    return () => clearTimeout(timer);
  }, [unpainted]);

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
    const plan = planAnimations(previous, game, you);
    const key = () => nextKey.current++;
    const { play, turnHold } = plan;
    const click = lastClick.current;
    const clicked = play && click?.cardId === play.card.id ? click.rect : null;
    lastClick.current = null;
    const pile = prefersReducedMotion() ? undefined : pileRef.current?.getBoundingClientRect();
    const seatEl = (seat: number) => (seat === you ? meRef.current : seatRefs.current[seat]);
    const startEl = play && seatEl(play.fromSeat);
    const landsOn = play?.card.kind === 'trap' ? drawPileRef.current?.getBoundingClientRect() : pile;
    if (play && previous && startEl && pile && landsOn) {
      const from = clicked ?? centredRect(startEl.getBoundingClientRect(), pile.width);
      setFlight({ card: play.card, under: previous.top, underPainted: previous.color === null, from, to: landsOn });
    } else {
      setFlight(current => (current && (current.card.id === game.top.id || isChaotic(current.card)) ? current : null));
    }
    if (plan.reveal) setReveal({ ...plan.reveal, key: key() });
    setSkip(plan.skip && { ...plan.skip, key: key() });
    if (plan.spinAt !== null) setSpin({ key: key(), delay: plan.spinAt });
    if (plan.blast) {
      const { delay, shouts } = plan.blast;
      setBlast({ key: key(), delay });
      setBlastShouts(shouts.map(shouted => ({ ...shouted, key: key(), delay })));
    }
    if (plan.splash) {
      setSplash({ key: key(), delay: plan.splash.delay });
      setUnpainted({ color: plan.splash.was, ms: plan.splash.delay + PAINTED_MS });
    }
    if (plan.shout) setShout({ ...plan.shout, key: key() });
    if (plan.reaction) setReaction({ ...plan.reaction, key: key() });
    if (plan.drawShout) setDrawShout({ ...plan.drawShout, key: key() });
    if (plan.trap) {
      setTrapShout({ ...plan.trap, key: key() });
      setArmed({ ms: plan.trap.delay });
    }
    if (turnHold !== undefined) setHeld(turnHold && { ...turnHold, key: key() });
    const drawPile = drawPileRef.current?.getBoundingClientRect();
    if (!pile || !drawPile) return;
    const seatRect = (seat: number) => {
      const width = seat === you ? pile.width : pile.width * FAN_CARD_RATIO;
      const el = seatEl(seat);
      return el ? centredRect(el.getBoundingClientRect(), width) : null;
    };
    if (plan.handMoves) {
      const { flights: moving, ...before } = plan.handMoves;
      setHandsBefore({ ...before, key: key() });
      const flights = moving.flatMap(({ from, to, delay }) => {
        const [start, end] = [seatRect(from), seatRect(to)];
        return start && end ? [{ key: key(), seat: to, from: start, to: end, delay }] : [];
      });
      setHandFlights(current => [...current, ...flights]);
    }
    const added = plan.draws.flatMap(({ seat, delay }) => {
      const to = seatRect(seat);
      return to ? [{ key: key(), seat, from: drawPile, to, delay }] : [];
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
    splash,
    endSplash,
    color: unpainted ? unpainted.color : game.color,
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

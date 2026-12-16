import type { Card, Color, GameView } from '@lastcard/shared';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { socket } from './socket';
import { centredRect, drawsToAnimate, playToAnimate, revealedColor, shoutToShow, skippedSeat, type Shout } from './tableEvents';
import { FLIGHT_MS } from './timing';

interface PlayFlight {
  card: Card;
  under: Card;
  from: DOMRect;
  to: DOMRect;
}
interface DrawFlight {
  key: number;
  from: DOMRect;
  to: DOMRect;
  delay: number;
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

const DRAW_GAP_MS = 120;
const FAN_CARD_RATIO = 0.28;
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
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const endReveal = useCallback(() => setReveal(null), []);
  const [skip, setSkip] = useState<SkipHold | null>(null);
  const endSkip = useCallback(() => setSkip(null), []);
  const [shout, setShout] = useState<ShoutShown | null>(null);
  const endShout = useCallback(() => setShout(null), []);
  const [drawShout, setDrawShout] = useState<DrawShout | null>(null);
  const endDrawShout = useCallback(() => setDrawShout(null), []);
  const turn = skip ? skip.seat : game.turn;

  const rememberClick = (cardId: number, rect: DOMRect) => {
    lastClick.current = { cardId, rect };
  };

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
    const seatEl = (seat: number) => (seat === you ? meRef.current : seatRefs.current[seat]);
    const startEl = next && seatEl(next.fromSeat);
    const playFlies = Boolean(next && previous && startEl && pile);
    const afterPlay = playFlies ? FLIGHT_MS : 0;
    if (next && previous && startEl && pile) {
      const from = clicked ?? centredRect(startEl.getBoundingClientRect(), pile.width);
      setFlight({ card: next.card, under: previous.top, from, to: pile });
    } else {
      setFlight(current => (current?.card.id === game.top.id ? current : null));
    }
    const color = revealedColor(previous, game, you);
    if (color) setReveal({ key: nextKey.current++, color, delay: afterPlay });
    const skipped = skippedSeat(previous, game);
    setSkip(skipped === null ? null : { key: nextKey.current++, seat: skipped, delay: afterPlay });
    const shouted = shoutToShow(previous, game);
    if (shouted) setShout({ ...shouted, key: nextKey.current++ });
    const draws = drawsToAnimate(previous, game);
    const mostDrawn = Math.max(0, ...draws.map(d => d.count));
    if (mostDrawn > 1) setDrawShout({ key: nextKey.current++, mark: `+${mostDrawn}`, delay: afterPlay });
    const drawPile = drawPileRef.current?.getBoundingClientRect();
    if (!pile || !drawPile) return;
    const added = draws.flatMap(({ seat, count }) => {
      const target = seatEl(seat);
      if (!target) return [];
      const width = seat === you ? pile.width : pile.width * FAN_CARD_RATIO;
      const to = centredRect(target.getBoundingClientRect(), width);
      return Array.from({ length: count }, (_, i) => ({ key: nextKey.current++, from: drawPile, to, delay: afterPlay + i * DRAW_GAP_MS }));
    });
    if (added.length > 0) setDrawFlights(current => [...current, ...added]);
  }, [game, you]);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const place = () => {
      const target = turn === you ? playArea(actionsRef.current, handRef.current) : seatRefs.current[turn]?.getBoundingClientRect();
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
    reveal,
    endReveal,
    skip,
    endSkip,
    shout,
    endShout,
    drawShout,
    endDrawShout,
  };
}

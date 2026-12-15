import type { Card, Color, GameView } from '@lastcard/shared';

export interface Flight { card: Card; fromSeat: number }
export interface Draw { seat: number; count: number }

export function playToAnimate(prev: GameView | null, next: GameView): Flight | null {
  if (!prev || next.lastAction?.move !== 'play' || next.top.id === prev.top.id) return null;
  return { card: next.top, fromSeat: next.lastAction.seat };
}

export function drawsToAnimate(prev: GameView | null, next: GameView): Draw[] {
  if (!prev || prev.winner !== null) return [];
  return next.counts.flatMap((count, seat) => (count > prev.counts[seat] ? [{ seat, count: count - prev.counts[seat] }] : []));
}

export function revealedColour(prev: GameView | null, next: GameView, you: number): Color | null {
  const play = playToAnimate(prev, next);
  return play && play.card.color === null && play.fromSeat !== you ? next.color : null;
}

export function skippedSeat(prev: GameView | null, next: GameView): number | null {
  const play = playToAnimate(prev, next);
  if (play?.card.kind !== 'skip' || next.winner !== null) return null;
  const seats = next.counts.length;
  return (play.fromSeat + next.direction + seats) % seats;
}

export function centredRect(r: DOMRect, width: number): DOMRect {
  const height = width * 1.5;
  return new DOMRect(r.left + (r.width - width) / 2, r.top + (r.height - height) / 2, width, height);
}

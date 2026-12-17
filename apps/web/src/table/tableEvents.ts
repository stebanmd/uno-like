import type { Card, Color, GameView, Moment } from '@lastcard/shared';

interface Flight {
  card: Card;
  fromSeat: number;
}
export interface Draw {
  seat: number;
  count: number;
}

export function playToAnimate(prev: GameView | null, next: GameView): Flight | null {
  if (!prev || next.lastAction?.move !== 'play' || next.top.id === prev.top.id) return null;
  return { card: next.top, fromSeat: next.lastAction.seat };
}

export function drawsToAnimate(prev: GameView | null, next: GameView): Draw[] {
  if (!prev || prev.winner !== null) return [];
  return next.counts.flatMap((count, seat) => (count > prev.counts[seat] ? [{ seat, count: count - prev.counts[seat] }] : []));
}

export function revealedColor(prev: GameView | null, next: GameView, you: number): Color | null {
  const play = playToAnimate(prev, next);
  return play && play.card.color === null && play.fromSeat !== you ? next.color : null;
}

export function skippedSeat(prev: GameView | null, next: GameView): number | null {
  const play = playToAnimate(prev, next);
  if (play?.card.kind !== 'skip' || next.winner !== null) return null;
  const seats = next.counts.length;
  return (play.fromSeat + next.direction + seats) % seats;
}

export interface Shout {
  seat: number;
  mark: '1' | '!';
}

export function shoutToShow(prev: GameView | null, next: GameView): Shout | null {
  const action = next.lastAction;
  if (!prev || !action || JSON.stringify(action) === JSON.stringify(prev.lastAction)) return null;
  if (action.move === 'callLast') return { seat: action.seat, mark: '1' };
  if (action.move === 'catch') return { seat: action.seat, mark: '!' };
  return null;
}

export function momentOf(prev: GameView | null, next: GameView, you: number): Moment | null {
  if (next.lastAction === null && prev?.lastAction !== null) return { type: 'deal', seats: next.counts.length };
  const draws = drawsToAnimate(prev, next);
  const play = playToAnimate(prev, next);
  if (play) {
    const mostDrawn = Math.max(0, ...draws.map(d => d.count));
    return { type: 'play', kind: play.card.kind, draws: mostDrawn, reveal: revealedColor(prev, next, you) !== null };
  }
  if (shoutToShow(prev, next)?.mark === '!') return { type: 'catch' };
  if (next.lastAction?.move === 'draw' && draws.length > 0) return { type: 'draw', count: draws[0].count };
  return null;
}

export function centredRect(r: DOMRect, width: number): DOMRect {
  const height = width * 1.5;
  return new DOMRect(r.left + (r.width - width) / 2, r.top + (r.height - height) / 2, width, height);
}

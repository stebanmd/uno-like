import type { Card, GameView } from '@lastcard/shared';

export interface Flight { card: Card; fromSeat: number }

export function playToAnimate(prev: GameView | null, next: GameView): Flight | null {
  if (!prev || next.lastAction?.move !== 'play' || next.top.id === prev.top.id) return null;
  return { card: next.top, fromSeat: next.lastAction.seat };
}

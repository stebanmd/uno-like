import { isChaotic, TRAP_CARDS, type Card, type Color, type GameView, type Moment } from '@lastcard/shared';

interface Flight {
  card: Card;
  fromSeat: number;
}
export interface Draw {
  seat: number;
  count: number;
}

const sameAction = (prev: GameView, next: GameView) => JSON.stringify(next.lastAction) === JSON.stringify(prev.lastAction);

export function playToAnimate(prev: GameView | null, next: GameView): Flight | null {
  const action = next.lastAction;
  if (!prev || action?.move !== 'play') return null;
  if (action.card && isChaotic(action.card)) return sameAction(prev, next) ? null : { card: action.card, fromSeat: action.seat };
  if (next.top.id === prev.top.id) return null;
  return { card: next.top, fromSeat: action.seat };
}

export interface HandMove {
  from: number;
  to: number;
  count: number;
}

export function handsToMove(prev: GameView | null, next: GameView): HandMove[] {
  const play = playToAnimate(prev, next);
  if (!play || next.winner !== null) return [];
  const held = (seat: number) => prev!.counts[seat] - (seat === play.fromSeat ? 1 : 0);
  const move = (from: number, to: number) => ({ from, to, count: held(from) });
  if (play.card.kind === 'swap') {
    const other = next.lastAction!.target!;
    return [move(play.fromSeat, other), move(other, play.fromSeat)];
  }
  if (play.card.kind !== 'twist') return [];
  const seats = next.counts.length;
  return next.counts.map((_, seat) => move(seat, (seat + next.direction + seats) % seats));
}

export function drawsToAnimate(prev: GameView | null, next: GameView): Draw[] {
  if (!prev || prev.winner !== null || handsToMove(prev, next).length > 0) return [];
  if (playToAnimate(prev, next)?.card.kind === 'tnt')
    return (next.lastAction!.blast ?? []).flatMap((count, seat) => (count > 0 ? [{ seat, count }] : []));
  return next.counts.flatMap((count, seat) => (count > prev.counts[seat] ? [{ seat, count: count - prev.counts[seat] }] : []));
}

export function revealedColor(prev: GameView | null, next: GameView, you: number): Color | null {
  const play = playToAnimate(prev, next);
  return play && play.card.color === null && !isChaotic(play.card) && play.fromSeat !== you ? next.color : null;
}

export function skippedSeat(prev: GameView | null, next: GameView): number | null {
  const play = playToAnimate(prev, next);
  if (play?.card.kind !== 'skip' || next.winner !== null) return null;
  const seats = next.counts.length;
  return (play.fromSeat + next.direction + seats) % seats;
}

export interface Shout {
  seat: number;
  mark: '1' | '!' | 'challenge';
}

export function shoutToShow(prev: GameView | null, next: GameView): Shout | null {
  const action = next.lastAction;
  if (!prev || !action || sameAction(prev, next)) return null;
  if (action.move === 'callLast') return { seat: action.seat, mark: '1' };
  if (action.move === 'catch') return { seat: action.seat, mark: '!' };
  if (action.move === 'challenge') return { seat: action.seat, mark: 'challenge' };
  return null;
}

export interface ChallengeOutcome {
  seat: number;
  bluff: boolean;
}

export function challengeOutcome(prev: GameView | null, next: GameView): ChallengeOutcome | null {
  const action = next.lastAction;
  if (shoutToShow(prev, next)?.mark !== 'challenge') return null;
  return { seat: action!.target!, bluff: action!.bluff! };
}

export function momentOf(prev: GameView | null, next: GameView, you: number): Moment | null {
  if (next.lastAction === null && prev?.lastAction !== null) return { type: 'deal', seats: next.counts.length };
  const draws = drawsToAnimate(prev, next);
  const play = playToAnimate(prev, next);
  const sprung = next.lastAction?.sprung === undefined ? {} : { trap: TRAP_CARDS };
  if (play) {
    const mostDrawn = Math.max(0, ...draws.map(d => d.count));
    return {
      type: 'play',
      kind: play.card.kind,
      draws: mostDrawn,
      reveal: revealedColor(prev, next, you) !== null,
      ...(play.card.kind === 'tnt' && { blast: mostDrawn }),
      ...sprung,
    };
  }
  const shout = shoutToShow(prev, next)?.mark;
  if (shout === '!') return { type: 'catch', count: next.lastAction!.count, ...sprung };
  if (shout === 'challenge') return { type: 'challenge', count: next.lastAction!.count!, ...sprung };
  if (next.lastAction?.move === 'draw' && draws.length > 0) return { type: 'draw', count: draws[0].count, ...sprung };
  return null;
}

export function centredRect(r: DOMRect, width: number): DOMRect {
  const height = width * 1.5;
  return new DOMRect(r.left + (r.width - width) / 2, r.top + (r.height - height) / 2, width, height);
}

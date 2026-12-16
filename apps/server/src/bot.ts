import type { Card, Color, GameView, Move } from '@lastcard/shared';
import type { Rng } from './engine/deck';

const CALLS_LAST_CARD = 2 / 3;

function favouriteColor(view: GameView, except: Card): Color {
  const counts = new Map<Color, number>();
  for (const c of view.hand) if (c !== except && c.color) counts.set(c.color, (counts.get(c.color) ?? 0) + 1);
  let best = view.color;
  for (const [color, n] of counts) if (n > (counts.get(best) ?? 0)) best = color;
  return best;
}

export function chooseMove(view: GameView, rng: Rng = Math.random): Move {
  if (view.canCallLast && rng() < CALLS_LAST_CARD) return { type: 'callLast' };
  const playable = view.hand.filter(c => view.playable.includes(c.id));
  const pick =
    playable.find(c => c.color === view.color) ??
    playable.find(c => c.color !== null) ??
    playable.find(c => c.kind === 'wild') ??
    playable.find(c => c.kind === 'wild4');
  if (pick)
    return pick.color ? { type: 'play', cardId: pick.id } : { type: 'play', cardId: pick.id, chosenColor: favouriteColor(view, pick) };
  return view.canDraw ? { type: 'draw' } : { type: 'pass' };
}

import type { GameView, Move } from '@lastcard/shared';
import { favouriteColor } from './engine/game';
import type { Rng } from './engine/deck';

const CALLS_LAST_CARD = 2 / 3;

export function chooseMove(view: GameView, rng: Rng = Math.random): Move {
  if (view.canCallLast && rng() < CALLS_LAST_CARD) return { type: 'callLast' };
  const playable = view.hand.filter(c => view.playable.includes(c.id));
  const pick =
    playable.find(c => c.color === view.color) ??
    playable.find(c => c.color !== null) ??
    playable.find(c => c.kind === 'wild') ??
    playable.find(c => c.kind === 'wild4');
  if (pick)
    return pick.color
      ? { type: 'play', cardId: pick.id }
      : {
          type: 'play',
          cardId: pick.id,
          chosenColor: favouriteColor(
            view.hand.filter(c => c !== pick),
            view.color,
          ),
        };
  return view.canDraw ? { type: 'draw' } : { type: 'pass' };
}

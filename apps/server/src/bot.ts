import type { GameView, Move } from '@lastcard/shared';
import { favouriteColor } from './engine/game';
import type { Rng } from './engine/deck';

const CALLS_LAST_CARD = 2 / 3;
const CHALLENGES = 0.65;
const BLUFFS = 0.5;

export const fewestCards = (view: GameView) =>
  view.counts.reduce(
    (best, count, seat) => (seat !== view.turn && (best === view.turn || count < view.counts[best]) ? seat : best),
    view.turn,
  );

export function chooseMove(view: GameView, rng: Rng = Math.random, canBluff = false): Move {
  if (view.canCallLast && rng() < CALLS_LAST_CARD) return { type: 'callLast' };
  if (view.canChallenge && rng() < CHALLENGES) return { type: 'challenge' };
  const playable = view.hand.filter(c => view.playable.includes(c.id));
  const wild4 = playable.find(c => c.kind === 'wild4');
  const bluff = canBluff && wild4 && playable.length > 1 && rng() < BLUFFS ? wild4 : undefined;
  const pick =
    bluff ??
    playable.find(c => c.color === view.color) ??
    playable.find(c => c.color !== null) ??
    playable.find(c => c.kind === 'wild') ??
    playable.find(c => c.kind === 'wild4');
  if (pick?.kind === 'swap') return { type: 'play', cardId: pick.id, swapWith: fewestCards(view) };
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

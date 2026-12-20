import type { Rules } from '@lastcard/shared';
import { chooseMove } from './bot';
import { applyMove, createGame, legalMoves } from './engine/game';
import { mulberry32 } from './engine/testUtils';
import { gameViewFor } from './engine/view';

const EVERY_RULE: Rules = { stacking: true, drawUntilMatch: true, jumpIn: true, challenge: true, swapTwist: true, chaoticCards: true };
const ROUNDS = 100;
const LONG_ROUND = 4000;

function turnsToFinish(seed: number): number {
  const rng = mulberry32(seed);
  let state = createGame(4, rng, EVERY_RULE);
  let turns = 0;
  while (state.winner === null && turns < LONG_ROUND) {
    const seat = state.turn;
    const chosen = applyMove(state, seat, chooseMove(gameViewFor(state, seat), rng, true), rng);
    const result = chosen.ok ? chosen : applyMove(state, seat, legalMoves(state, seat)[0], rng);
    if (!result.ok) throw new Error(`seat ${seat} has no legal move`);
    state = result.state;
    turns++;
  }
  return turns;
}

describe('bot rounds with every rule on', () => {
  const turns = Array.from({ length: ROUNDS }, (_, i) => turnsToFinish(i + 1)).toSorted((a, b) => a - b);

  it('usually end within three hundred turns', () => expect(turns[ROUNDS / 2]).toBeLessThan(300));

  it('rarely run past four thousand turns', () => expect(turns.filter(n => n >= LONG_ROUND).length).toBeLessThanOrEqual(ROUNDS / 10));
});

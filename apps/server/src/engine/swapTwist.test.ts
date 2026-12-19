import type { Card } from '@lastcard/shared';
import { createDeck } from './deck';
import { applyMove, legalMoves, type GameState, type MoveResult } from './game';
import { card, makeState } from './testUtils';

function ok(r: MoveResult): GameState {
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const filler = () => card('number', 'yellow', 9);
const swap = (s: GameState, seat: number, c: Card, swapWith: number) => ok(applyMove(s, seat, { type: 'play', cardId: c.id, swapWith }));
const play = (s: GameState, seat: number, c: Card) => ok(applyMove(s, seat, { type: 'play', cardId: c.id }));

const count = (deck: Card[], kind: Card['kind']) => deck.filter(c => c.kind === kind).length;

describe('the deck', () => {
  it('holds two swaps and two twists of each colour with the rule on', () => {
    const deck = createDeck(true);
    expect(count(deck, 'swap')).toBe(8);
    expect(count(deck, 'twist')).toBe(8);
    expect(new Set(deck.map(c => c.id)).size).toBe(deck.length);
  });

  it('leaves them out with the rule off', () => {
    expect(count(createDeck(), 'swap') + count(createDeck(), 'twist')).toBe(0);
  });
});

describe('swap', () => {
  it('lets you pick any other player', () => {
    const redSwap = card('swap', 'red');
    const s = makeState({ hands: [[redSwap, filler()], [filler()], [filler()], [filler()]] });
    expect(legalMoves(s, 0).filter(m => m.type === 'play')).toEqual(
      [1, 2, 3].map(swapWith => ({ type: 'play', cardId: redSwap.id, swapWith })),
    );
  });

  it('trades hands with the player picked and passes the turn on', () => {
    const redSwap = card('swap', 'red');
    const mine = [card('number', 'blue', 1), card('number', 'blue', 2)];
    const theirs = [card('number', 'green', 3), card('number', 'green', 4), card('number', 'green', 5)];
    const s = swap(makeState({ hands: [[redSwap, ...mine], [filler()], theirs, [filler()]] }), 0, redSwap, 2);
    expect(s.hands[0]).toEqual(theirs);
    expect(s.hands[2]).toEqual(mine);
    expect(s.turn).toBe(1);
    expect(s.lastAction).toMatchObject({ seat: 0, move: 'play', target: 2 });
  });

  it('plays on another swap of any colour', () => {
    const blueSwap = card('swap', 'blue');
    const s = makeState({ discard: [card('swap', 'red')], hands: [[blueSwap, filler()], [filler()], [filler()], [filler()]] });
    expect(legalMoves(s, 0)).toContainEqual({ type: 'play', cardId: blueSwap.id, swapWith: 1 });
  });

  it('makes whoever is left with one card call last card or be caught', () => {
    const redSwap = card('swap', 'red');
    const s = swap(
      makeState({ hands: [[redSwap, filler(), filler()], [filler(), filler()], [card('number', 'red', 1)], [filler()]] }),
      0,
      redSwap,
      2,
    );
    expect(s.hands[0]).toHaveLength(1);
    expect(s.catchable).toEqual([0]);
    expect(legalMoves(s, 0)).toContainEqual({ type: 'callLast' });
    expect(legalMoves(s, 1)).toContainEqual({ type: 'catch' });
  });

  it('leaves a player outside the swap who already holds one card alone', () => {
    const redSwap = card('swap', 'red');
    const s = swap(
      makeState({ hands: [[redSwap, filler(), filler()], [filler(), filler()], [filler(), filler()], [filler()]] }),
      0,
      redSwap,
      2,
    );
    expect(s.catchable).toEqual([]);
    expect(legalMoves(s, 1).some(m => m.type === 'catch')).toBe(false);
  });

  it('wins the round when it is the last card, with no swap', () => {
    const redSwap = card('swap', 'red');
    const s = swap(
      makeState({ saidLast: [true, false, false, false], hands: [[redSwap], [filler()], [filler(), filler()], [filler()]] }),
      0,
      redSwap,
      2,
    );
    expect(s.winner).toBe(0);
    expect(s.hands[2]).toHaveLength(2);
  });
});

const hands = () => [
  [card('twist', 'red'), filler()],
  [filler(), filler()],
  [filler(), filler(), filler()],
  [filler(), filler(), filler(), filler()],
];

describe('twist', () => {
  it('moves every hand one seat along the direction of play', () => {
    const start = hands();
    const s = play(makeState({ hands: start }), 0, start[0][0]);
    expect(s.hands.map(h => h.length)).toEqual([4, 1, 2, 3]);
    expect(s.hands[1]).toEqual([start[0][1]]);
    expect(s.turn).toBe(1);
  });

  it('moves them the other way after a reverse', () => {
    const start = hands();
    const s = play(makeState({ hands: start, direction: -1 }), 0, start[0][0]);
    expect(s.hands.map(h => h.length)).toEqual([2, 3, 4, 1]);
    expect(s.turn).toBe(3);
  });
});

it('never lets anyone jump in on a swap or a twist', () => {
  for (const kind of ['swap', 'twist'] as const) {
    const [played, twin] = [card(kind, 'red'), card(kind, 'red')];
    const s = ok(
      applyMove(makeState({ jumpIn: true, hands: [[played, filler()], [filler()], [twin, filler()], [filler()]] }), 0, {
        type: 'play',
        cardId: played.id,
        ...(kind === 'swap' && { swapWith: 1 }),
      }),
    );
    expect(s.jumpable).toBe(false);
    expect(legalMoves(s, 2).some(m => m.type === 'jumpIn')).toBe(false);
  }
});

it('lets every player handed one card by a twist call last card or be caught', () => {
  const redTwist = card('twist', 'red');
  const start = [[redTwist, filler(), filler()], [filler()], [filler(), filler()], [filler()]];
  const s = play(makeState({ hands: start }), 0, redTwist);
  expect(s.catchable).toEqual([0, 2]);
  const caught = ok(applyMove(s, 1, { type: 'catch' }));
  expect(caught.hands[0]).toHaveLength(3);
  expect(caught.catchable).toEqual([2]);
  const called = ok(applyMove(caught, 2, { type: 'callLast' }));
  expect(called.catchable).toEqual([]);
});

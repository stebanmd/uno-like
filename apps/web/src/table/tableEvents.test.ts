import type { Card, GameView, LastAction } from '@lastcard/shared';
import { drawsToAnimate, handsToMove, momentOf, playToAnimate, revealedColor, shoutToShow, skippedSeat } from './tableEvents';

const card = (id: number, color: Card['color'] = 'red'): Card => ({ id, kind: 'number', color, value: 5 });
const game = (top: Card, lastAction: LastAction | null): GameView => ({ top, lastAction }) as GameView;

it('flies the new top card from the seat that played it', () => {
  const next = game(card(2), { seat: 2, move: 'play', card: card(2) });
  expect(playToAnimate(game(card(1), null), next)).toEqual({ card: next.top, fromSeat: 2 });
});

it('does nothing when the top card is unchanged', () => {
  const top = card(1);
  expect(playToAnimate(game(top, null), game(top, { seat: 1, move: 'pass' }))).toBeNull();
});

it('does nothing without a previous view', () => {
  expect(playToAnimate(null, game(card(2), { seat: 0, move: 'play', card: card(2) }))).toBeNull();
});

it('does nothing for a draw', () => {
  expect(playToAnimate(game(card(1), null), game(card(1), { seat: 0, move: 'draw' }))).toBeNull();
});

it('does nothing when a new round deals a new top card', () => {
  expect(playToAnimate(game(card(1), { seat: 3, move: 'play', card: card(1) }), game(card(9), null))).toBeNull();
});

it('flies a wild as it was played', () => {
  const wild: Card = { id: 7, kind: 'wild', color: null, value: null };
  expect(playToAnimate(game(card(1), null), game(wild, { seat: 0, move: 'play', card: wild }))?.card).toEqual(wild);
});

const counted = (counts: number[], winner: number | null = null): GameView => ({ counts, winner }) as GameView;

it('flies one card to a player who drew one', () => {
  expect(drawsToAnimate(counted([7, 7, 7, 7]), counted([7, 8, 7, 7]))).toEqual([{ seat: 1, count: 1 }]);
});

it('flies two cards after a draw two', () => {
  expect(drawsToAnimate(counted([7, 7, 7, 7]), counted([6, 7, 9, 7]))).toEqual([{ seat: 2, count: 2 }]);
});

it('flies four cards after a wild draw four', () => {
  expect(drawsToAnimate(counted([7, 7, 7, 7]), counted([7, 7, 7, 11]))).toEqual([{ seat: 3, count: 4 }]);
});

it('flies no draws without a previous view', () => {
  expect(drawsToAnimate(null, counted([7, 7, 7, 7]))).toEqual([]);
});

it('flies no draws when a new round deals fresh hands', () => {
  expect(drawsToAnimate(counted([3, 1, 0, 5], 2), counted([7, 7, 7, 7]))).toEqual([]);
});

const wild: Card = { id: 7, kind: 'wild', color: null, value: null };
const wildPlayedBy = (seat: number): GameView => ({ ...game(wild, { seat, move: 'play', card: wild }), color: 'green' });

it("reveals another player's chosen color", () => {
  expect(revealedColor(game(card(1), null), wildPlayedBy(2), 0)).toBe('green');
});

it('does not reveal your own chosen color', () => {
  expect(revealedColor(game(card(1), null), wildPlayedBy(2), 2)).toBeNull();
});

it('reveals nothing for a colored card', () => {
  expect(revealedColor(game(card(1), null), game(card(2), { seat: 2, move: 'play', card: card(2) }), 0)).toBeNull();
});

it('reveals nothing when the top card is unchanged', () => {
  expect(revealedColor(wildPlayedBy(2), wildPlayedBy(2), 0)).toBeNull();
});

it('reveals nothing without a previous view', () => {
  expect(revealedColor(null, wildPlayedBy(2), 0)).toBeNull();
});

const played = (seat: number, top: Card, extra: Partial<GameView> = {}): GameView =>
  ({ top, lastAction: { seat, move: 'play', card: top }, counts: [5, 5, 5, 5], direction: 1, winner: null, ...extra }) as GameView;

describe('skippedSeat', () => {
  const skip: Card = { id: 8, kind: 'skip', color: 'red', value: null };

  it('skips the next seat clockwise', () => expect(skippedSeat(game(card(1), null), played(0, skip))).toBe(1));
  it('skips the previous seat counter-clockwise', () =>
    expect(skippedSeat(game(card(1), null), played(0, skip, { direction: -1 }))).toBe(3));
  it('skips nobody when the skip wins the round', () =>
    expect(skippedSeat(game(card(1), null), played(0, skip, { winner: 0 }))).toBeNull());
  it('skips nobody for a number card', () => expect(skippedSeat(game(card(1), null), played(0, card(2)))).toBeNull());
  it('skips nobody without a previous view', () => expect(skippedSeat(null, played(0, skip))).toBeNull());
});

describe('shoutToShow', () => {
  const top = card(1);
  const after = (lastAction: LastAction | null) => game(top, lastAction);

  it('shouts 1 for a last card call', () =>
    expect(shoutToShow(after(null), after({ seat: 2, move: 'callLast' }))).toEqual({ seat: 2, mark: '1' }));
  it('shouts ! from the player who catches', () =>
    expect(shoutToShow(after(null), after({ seat: 3, move: 'catch', target: 0 }))).toEqual({ seat: 3, mark: '!' }));
  it('stays quiet when the last action is unchanged', () =>
    expect(shoutToShow(after({ seat: 2, move: 'callLast' }), after({ seat: 2, move: 'callLast' }))).toBeNull());
  it('stays quiet for a play', () => expect(shoutToShow(after(null), after({ seat: 2, move: 'play', card: top }))).toBeNull());
  it('stays quiet without a previous view', () => expect(shoutToShow(null, after({ seat: 2, move: 'callLast' }))).toBeNull());
});

const viewOf = (overrides: Partial<GameView>): GameView =>
  ({ top: card(1), lastAction: null, counts: [5, 5, 5, 5], winner: null, turn: 0, color: 'red', ...overrides }) as GameView;

describe('the moment to play out', () => {
  it('deals when a round opens', () => {
    expect(momentOf(null, viewOf({ counts: [7, 7, 7, 7] }), 0)).toEqual({ type: 'deal', seats: 4 });
  });

  it('deals again when the next round opens', () => {
    const lastRound = viewOf({ winner: 2, lastAction: { seat: 2, move: 'play', card: card(1) } });
    expect(momentOf(lastRound, viewOf({ top: card(9), counts: [7, 7, 7, 7] }), 0)).toEqual({ type: 'deal', seats: 4 });
  });

  it('does not deal again when nothing has been played yet', () => {
    expect(momentOf(viewOf({}), viewOf({}), 0)).toBeNull();
  });

  it('plays a draw four with its color shown to the others', () => {
    const drawFour: Card = { id: 8, kind: 'wild4', color: null, value: null };
    const next = viewOf({ top: drawFour, color: 'blue', counts: [5, 4, 9, 5], lastAction: { seat: 1, move: 'play', card: drawFour } });
    expect(momentOf(viewOf({}), next, 0)).toEqual({ type: 'play', kind: 'wild4', draws: 4, reveal: true });
    expect(momentOf(viewOf({}), next, 1)).toEqual({ type: 'play', kind: 'wild4', draws: 4, reveal: false });
  });

  it('plays out a catch', () => {
    const next = viewOf({ counts: [7, 5, 5, 5], lastAction: { seat: 1, move: 'catch', target: 0 } });
    expect(momentOf(viewOf({}), next, 0)).toEqual({ type: 'catch' });
  });

  it('flies the card someone drew', () => {
    expect(momentOf(viewOf({}), viewOf({ counts: [5, 6, 5, 5], lastAction: { seat: 1, move: 'draw' } }), 0)).toEqual({
      type: 'draw',
      count: 1,
    });
  });

  it('flies every card of a stack someone drew', () => {
    const drewStack = viewOf({ counts: [5, 11, 5, 5], lastAction: { seat: 1, move: 'draw', count: 6 } });
    expect(momentOf(viewOf({}), drewStack, 0)).toEqual({ type: 'draw', count: 6 });
  });
});

const handsAfter = (kind: 'swap' | 'twist', counts: number[], direction: 1 | -1 = 1): GameView => {
  const top: Card = { id: 2, kind, color: 'red', value: null };
  return { top, counts, direction, winner: null, lastAction: { seat: 0, move: 'play', card: top, target: 2 } } as GameView;
};

describe('hands moving', () => {
  const before = { top: card(1), counts: [3, 7, 5, 2], winner: null } as unknown as GameView;

  it('sends both hands across on a swap, and draws nothing', () => {
    const swapped = handsAfter('swap', [5, 7, 2, 2]);
    expect(handsToMove(before, swapped)).toEqual([
      { from: 0, to: 2, count: 2 },
      { from: 2, to: 0, count: 5 },
    ]);
    expect(drawsToAnimate(before, swapped)).toEqual([]);
  });

  it('moves every hand a seat along the direction of play on a twist', () =>
    expect(handsToMove(before, handsAfter('twist', [7, 5, 2, 2], -1)).map(m => m.to)).toEqual([3, 0, 1, 2]));
});

describe('chaotic cards', () => {
  const tnt: Card = { id: 40, kind: 'tnt', color: null, value: null };
  const trap: Card = { id: 41, kind: 'trap', color: null, value: null };
  const before = viewOf({ lastAction: { seat: 3, move: 'pass' } });

  it('flies a chaotic card though the top card stays the same', () => {
    const next = viewOf({ lastAction: { seat: 1, move: 'play', card: trap }, counts: [5, 4, 5, 5] });
    expect(playToAnimate(before, next)).toEqual({ card: trap, fromSeat: 1 });
    expect(playToAnimate(next, next)).toBeNull();
  });

  it('reveals no colour for a chaotic card', () => {
    const next = viewOf({ lastAction: { seat: 1, move: 'play', card: trap }, counts: [5, 4, 5, 5] });
    expect(revealedColor(before, next, 0)).toBeNull();
  });

  it('flies each player their share of a TNT, its player too', () => {
    const next = viewOf({ lastAction: { seat: 1, move: 'play', card: tnt, blast: [2, 1, 0, 6] }, counts: [7, 5, 5, 11] });
    expect(drawsToAnimate(before, next)).toEqual([
      { seat: 0, count: 2 },
      { seat: 1, count: 1 },
      { seat: 3, count: 6 },
    ]);
    expect(momentOf(before, next, 0)).toEqual({ type: 'play', kind: 'tnt', draws: 6, reveal: false, blast: 6 });
  });
});

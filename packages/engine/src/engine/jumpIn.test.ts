import type { Card, Color } from '@lastcard/shared';
import { applyMove, createGame, legalMoves, type GameState, type MoveResult } from './game';
import { card, makeState, mulberry32 } from './testUtils';

function ok(r: MoveResult): GameState {
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const filler = () => card('number', 'yellow', 9);
const play = (s: GameState, seat: number, c: Card, chosenColor?: Color) =>
  ok(applyMove(s, seat, { type: 'play', cardId: c.id, chosenColor }));
const jumpIn = (s: GameState, seat: number, c: Card) => ok(applyMove(s, seat, { type: 'jumpIn', cardId: c.id }));
function jumpState(hands: Card[][], overrides: Partial<GameState> = {}): GameState {
  const color = hands[overrides.turn ?? 0][0].color ?? 'red';
  return makeState({ jumpIn: true, hands, color, discard: [card('number', color, 5)], ...overrides });
}

describe('jump in', () => {
  it('starts with the rule from the room', () => {
    expect(
      createGame(4, mulberry32(1), {
        stacking: false,
        drawUntilMatch: false,
        jumpIn: true,
        challenge: false,
        swapTwist: false,
        chaoticCards: false,
      }).jumpIn,
    ).toBe(true);
    expect(createGame(4, mulberry32(1)).jumpIn).toBe(false);
  });

  it('lets another player play the identical card out of turn, and play goes on after them', () => {
    const [blue2, otherBlue2] = [card('number', 'blue', 2), card('number', 'blue', 2)];
    let s = jumpState([[blue2, filler()], [filler()], [filler()], [otherBlue2, filler()]]);
    s = play(s, 0, blue2);
    expect(s.turn).toBe(1);
    expect(legalMoves(s, 3)).toContainEqual({ type: 'jumpIn', cardId: otherBlue2.id });
    s = jumpIn(s, 3, otherBlue2);
    expect(s.turn).toBe(0);
    expect(s.lastAction).toEqual({ seat: 3, move: 'play', card: otherBlue2 });
  });

  it('only allows a card of the same kind, colour and number', () => {
    const blue2 = card('number', 'blue', 2);
    const [red2, blue3] = [card('number', 'red', 2), card('number', 'blue', 3)];
    const s = play(jumpState([[blue2, filler()], [filler()], [red2, blue3], [filler()]]), 0, blue2);
    expect(legalMoves(s, 2).some(m => m.type === 'jumpIn')).toBe(false);
  });

  it('is off without the rule', () => {
    const [blue2, otherBlue2] = [card('number', 'blue', 2), card('number', 'blue', 2)];
    const s = play(makeState({ hands: [[blue2, filler()], [filler()], [otherBlue2, filler()], [filler()]], color: 'blue' }), 0, blue2);
    expect(legalMoves(s, 2).some(m => m.type === 'jumpIn')).toBe(false);
  });

  it('closes once the next player draws', () => {
    const [blue2, otherBlue2] = [card('number', 'blue', 2), card('number', 'blue', 2)];
    let s = play(jumpState([[blue2, filler()], [filler()], [otherBlue2, filler()], [filler()]]), 0, blue2);
    s = ok(applyMove(s, 1, { type: 'draw' }));
    expect(legalMoves(s, 2).some(m => m.type === 'jumpIn')).toBe(false);
  });

  it('lets a player jump in on their own card', () => {
    const [red2, otherRed2] = [card('number', 'red', 2), card('number', 'red', 2)];
    let s = play(jumpState([[red2, otherRed2, filler()], [filler()], [filler()], [filler()]]), 0, red2);
    s = jumpIn(s, 0, otherRed2);
    expect(s.turn).toBe(1);
  });

  it('turns play around twice when a reverse is jumped by its own player', () => {
    const [reverse, otherReverse] = [card('reverse', 'red'), card('reverse', 'red')];
    let s = jumpState([[filler()], [reverse, otherReverse, filler()], [filler()], [filler()]], { turn: 1 });
    s = play(s, 1, reverse);
    expect(s.turn).toBe(0);
    s = jumpIn(s, 1, otherReverse);
    expect(s.turn).toBe(2);
    expect(s.direction).toBe(1);
  });

  it('skips the player after the one who jumped in', () => {
    const [skip, otherSkip] = [card('skip', 'blue'), card('skip', 'blue')];
    let s = play(jumpState([[skip, filler()], [filler()], [filler()], [otherSkip, filler()]]), 0, skip);
    expect(s.turn).toBe(2);
    s = jumpIn(s, 3, otherSkip);
    expect(s.turn).toBe(1);
  });

  it.each(['wild', 'wild4'] as const)('never lets anyone jump in on a %s', kind => {
    const [wild, otherWild] = [card(kind, null), card(kind, null)];
    const s = play(jumpState([[wild, filler()], [filler()], [otherWild, filler()], [filler()]]), 0, wild, 'red');
    expect(s.jumpable).toBe(false);
    expect(legalMoves(s, 2).some(m => m.type === 'jumpIn')).toBe(false);
  });

  it('makes the victim of a +4 draw at once, as there is no jumping in on it', () => {
    const wild4 = card('wild4', null);
    const s = play(jumpState([[wild4, filler()], [filler()], [filler()], [filler()]]), 0, wild4, 'red');
    expect(s.hands[1]).toHaveLength(5);
    expect(s.turn).toBe(2);
  });

  it('wins the round when the jump empties the hand', () => {
    const [blue2, otherBlue2] = [card('number', 'blue', 2), card('number', 'blue', 2)];
    const s = jumpIn(play(jumpState([[blue2, filler()], [filler()], [otherBlue2], [filler()]]), 0, blue2), 2, otherBlue2);
    expect(s.winner).toBe(2);
    expect(legalMoves(s, 1)).toEqual([]);
  });

  it('lets the jumper call last card before jumping in', () => {
    const [blue2, otherBlue2] = [card('number', 'blue', 2), card('number', 'blue', 2)];
    const s = play(jumpState([[blue2, filler()], [filler()], [otherBlue2, filler()], [filler()]]), 0, blue2);
    expect(legalMoves(s, 2)).toContainEqual({ type: 'callLast' });
  });
});

describe('jump in on a +2 without stacking', () => {
  it('leaves the +2 for the next player to draw instead of drawing it at once', () => {
    const plus2 = card('draw2', 'green');
    const s = play(jumpState([[plus2, filler(), filler()], [filler()], [filler()], [filler()]]), 0, plus2);
    expect(s.pendingDraw).toBe(2);
    expect(s.turn).toBe(1);
    expect(s.hands[1]).toHaveLength(1);
    expect(legalMoves(s, 1)).toEqual([{ type: 'draw' }]);
  });

  it('spares the victim and hands only the jumper’s +2 to the player after them', () => {
    const [plus2, otherPlus2] = [card('draw2', 'green'), card('draw2', 'green')];
    let s = jumpState([[filler()], [otherPlus2, filler()], [filler()], [plus2, filler()]], { turn: 3 });
    s = play(s, 3, plus2);
    s = jumpIn(s, 1, otherPlus2);
    expect(s.pendingDraw).toBe(2);
    expect(s.turn).toBe(2);
    s = ok(applyMove(s, 2, { type: 'draw' }));
    expect(s.hands[0]).toHaveLength(1);
    expect(s.hands[2]).toHaveLength(3);
  });

  it('lets the victim jump in with their own identical +2', () => {
    const [plus2, otherPlus2] = [card('draw2', 'green'), card('draw2', 'green')];
    let s = play(jumpState([[plus2, filler()], [otherPlus2, filler()], [filler()], [filler()]]), 0, plus2);
    s = jumpIn(s, 1, otherPlus2);
    expect(s.turn).toBe(2);
    expect(s.pendingDraw).toBe(2);
  });
});

describe('jump in on a +2 with stacking', () => {
  it('adds the jumper’s +2 to the sum for the player after them', () => {
    const [plus2, otherPlus2, blue2] = [card('draw2', 'green'), card('draw2', 'green'), card('draw2', 'blue')];
    let s = jumpState([[filler()], [otherPlus2, filler()], [blue2, filler()], [plus2, filler()]], { turn: 3, stacking: true });
    s = play(s, 3, plus2);
    s = jumpIn(s, 1, otherPlus2);
    expect(s.pendingDraw).toBe(4);
    expect(s.turn).toBe(2);
    expect(s.hands[0]).toHaveLength(1);
    s = play(s, 2, blue2);
    expect(s.pendingDraw).toBe(6);
  });
});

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
const challenge = (s: GameState, seat: number) => ok(applyMove(s, seat, { type: 'challenge' }));
const challengeState = (hands: Card[][], overrides: Partial<GameState> = {}) => makeState({ challenge: true, hands, ...overrides });

const stackState = (hands: Card[][]) => challengeState(hands, { stacking: true });

describe('challenge', () => {
  it('starts with the rule from the room', () => {
    expect(
      createGame(4, mulberry32(1), {
        stacking: false,
        drawUntilMatch: false,
        jumpIn: false,
        challenge: true,
        swapTwist: false,
        chaoticCards: false,
      }).challenge,
    ).toBe(true);
    expect(createGame(4, mulberry32(1)).challenge).toBe(false);
  });

  it('leaves the +4 for the victim to take or challenge', () => {
    const wild4 = card('wild4', null);
    const s = play(challengeState([[wild4, filler(), filler()], [filler()], [filler()], [filler()]]), 0, wild4, 'blue');
    expect(s.turn).toBe(1);
    expect(s.pendingDraw).toBe(4);
    expect(s.hands[1]).toHaveLength(1);
    expect(legalMoves(s, 1)).toEqual([{ type: 'draw' }, { type: 'challenge' }]);
  });

  it('makes the bluffer draw 4 when they held the colour in play', () => {
    const wild4 = card('wild4', null);
    let s = play(challengeState([[wild4, card('number', 'red', 1)], [filler()], [filler()], [filler()]]), 0, wild4, 'blue');
    s = challenge(s, 1);
    expect(s.hands[0]).toHaveLength(5);
    expect(s.hands[1]).toHaveLength(1);
    expect(s.pendingDraw).toBe(0);
    expect(s.turn).toBe(2);
    expect(s.color).toBe('blue');
    expect(s.lastAction).toEqual({ seat: 1, move: 'challenge', target: 0, bluff: true, count: 4 });
  });

  it('makes the challenger draw 6 when the +4 was fair', () => {
    const wild4 = card('wild4', null);
    let s = play(
      challengeState([[wild4, card('number', 'blue', 1), card('wild', null)], [filler()], [filler()], [filler()]]),
      0,
      wild4,
      'blue',
    );
    s = challenge(s, 1);
    expect(s.hands[0]).toHaveLength(2);
    expect(s.hands[1]).toHaveLength(7);
    expect(s.turn).toBe(2);
    expect(s.lastAction).toEqual({ seat: 1, move: 'challenge', target: 0, bluff: false, count: 6 });
  });

  it('counts a card matching the number on the table as a bluff', () => {
    const wild4 = card('wild4', null);
    let s = challengeState([[wild4, card('number', 'yellow', 2), filler()], [filler()], [filler()], [filler()]], {
      color: 'green',
      discard: [card('number', 'green', 2)],
    });
    s = challenge(play(s, 0, wild4, 'blue'), 1);
    expect(s.lastAction).toMatchObject({ target: 0, bluff: true });
  });

  it('keeps the +2 as it was', () => {
    const plus2 = card('draw2', 'red');
    const s = play(challengeState([[plus2, filler()], [filler()], [filler()], [filler()]]), 0, plus2);
    expect(s.hands[1]).toHaveLength(3);
    expect(s.turn).toBe(2);
  });

  it('offers no challenge without the rule', () => {
    const wild4 = card('wild4', null);
    const s = play(
      makeState({ stacking: true, hands: [[wild4, card('number', 'red', 1), filler()], [filler()], [filler()], [filler()]] }),
      0,
      wild4,
      'blue',
    );
    expect(legalMoves(s, 1)).toEqual([{ type: 'draw' }]);
  });

  describe('with stacking', () => {
    it('lets only a victim with no +4 to stack challenge', () => {
      const [first, second] = [card('wild4', null), card('wild4', null)];
      const s = play(stackState([[first, filler()], [second, filler()], [filler()], [filler()]]), 0, first, 'blue');
      expect(legalMoves(s, 1).some(m => m.type === 'challenge')).toBe(false);
    });

    it('makes the first player draw the whole stack when they bluffed', () => {
      const [first, second] = [card('wild4', null), card('wild4', null)];
      let s = stackState([[first, card('number', 'red', 1)], [second, card('number', 'green', 3)], [filler()], [filler()]]);
      s = play(s, 0, first, 'green');
      s = play(s, 1, second, 'blue');
      expect(s.pendingDraw).toBe(8);
      s = challenge(s, 2);
      expect(s.hands[0]).toHaveLength(9);
      expect(s.hands[2]).toHaveLength(1);
      expect(s.turn).toBe(3);
      expect(s.color).toBe('blue');
      expect(s.lastAction).toEqual({ seat: 2, move: 'challenge', target: 0, bluff: true, count: 8 });
    });

    it('judges only the first player, so a bluffing second +4 goes unpunished', () => {
      const [first, second] = [card('wild4', null), card('wild4', null)];
      let s = stackState([[first, filler()], [second, card('number', 'green', 3)], [filler()], [filler()]]);
      s = play(s, 0, first, 'green');
      s = play(s, 1, second, 'blue');
      s = challenge(s, 2);
      expect(s.hands[2]).toHaveLength(11);
      expect(s.lastAction).toMatchObject({ target: 0, bluff: false, count: 10 });
    });

    it('forgets the challenge once the stack is drawn', () => {
      const first = card('wild4', null);
      let s = play(stackState([[first, filler(), filler()], [filler()], [filler()], [filler()]]), 0, first, 'green');
      s = ok(applyMove(s, 1, { type: 'draw' }));
      expect(s.challengeable).toBeNull();
    });
  });
});

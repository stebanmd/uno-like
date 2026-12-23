import type { Card } from '@lastcard/shared';
import { applyMove, createGame, legalMoves, type GameState, type MoveResult } from './game';
import { card, makeState, mulberry32 } from './testUtils';

function ok(r: MoveResult): GameState {
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const filler = () => card('number', 'yellow', 9);
const play = (s: GameState, seat: number, c: Card, chosenColor?: 'red' | 'green' | 'blue' | 'yellow') =>
  ok(applyMove(s, seat, { type: 'play', cardId: c.id, chosenColor }));

describe('without stacking', () => {
  it('makes the next player draw 2 and skips them', () => {
    const plus2 = card('draw2', 'red');
    const s = makeState({ hands: [[plus2, filler()], [card('draw2', 'blue')], [filler()], [filler()]] });
    const next = play(s, 0, plus2);
    expect(next.hands[1]).toHaveLength(3);
    expect(next.turn).toBe(2);
    expect(next.pendingDraw).toBe(0);
  });
});

const stackingState = (hands: Card[][]) => makeState({ stacking: true, hands });

describe('with stacking', () => {
  it('starts with the rule from the room', () => {
    expect(
      createGame(4, mulberry32(1), {
        stacking: true,
        drawUntilMatch: false,
        jumpIn: false,
        challenge: false,
        swapTwist: false,
        chaoticCards: false,
      }).stacking,
    ).toBe(true);
    expect(createGame(4, mulberry32(1)).stacking).toBe(false);
  });

  it('passes a +2 on to the next player instead of making them draw', () => {
    const plus2 = card('draw2', 'red');
    const s = stackingState([[plus2, filler()], [filler()], [filler()], [filler()]]);
    const next = play(s, 0, plus2);
    expect(next.pendingDraw).toBe(2);
    expect(next.turn).toBe(1);
    expect(next.hands[1]).toHaveLength(1);
  });

  it('lets the next player answer only with a +2, of any colour, or draw the sum', () => {
    const plus2 = card('draw2', 'red');
    const blue2 = card('draw2', 'blue');
    const red5 = card('number', 'red', 5);
    const wild4 = card('wild4', null);
    const s = play(stackingState([[plus2, filler()], [blue2, red5, wild4], [filler()], [filler()]]), 0, plus2);
    const moves = legalMoves(s, 1);
    expect(moves).toContainEqual({ type: 'play', cardId: blue2.id });
    expect(moves).toContainEqual({ type: 'draw' });
    expect(moves.some(m => m.type === 'play' && m.cardId !== blue2.id)).toBe(false);
  });

  it('adds up +2s until someone draws the whole sum and loses the turn', () => {
    const [a, b, c] = [card('draw2', 'red'), card('draw2', 'blue'), card('draw2', 'green')];
    let s = stackingState([[a, filler()], [b, filler()], [c, filler()], [filler()]]);
    s = play(s, 0, a);
    s = play(s, 1, b);
    s = play(s, 2, c);
    expect(s.pendingDraw).toBe(6);
    expect(s.turn).toBe(3);
    s = ok(applyMove(s, 3, { type: 'draw' }));
    expect(s.hands[3]).toHaveLength(7);
    expect(s.pendingDraw).toBe(0);
    expect(s.turn).toBe(0);
    expect(s.drawnCardId).toBeNull();
    expect(s.lastAction).toEqual({ seat: 3, move: 'draw', count: 6 });
  });

  it('stacks +4s, keeps the last colour chosen, and leaves it for the next player', () => {
    const [a, b, c] = [card('wild4', null), card('wild4', null), card('wild4', null)];
    const green7 = card('number', 'green', 7);
    let s = stackingState([[a, filler()], [b, filler()], [c, filler()], [filler()], [green7, filler()]]);
    s = { ...s, saidLast: [false, false, false, false, false] };
    s = play(s, 0, a, 'blue');
    s = play(s, 1, b, 'green');
    s = play(s, 2, c, 'green');
    s = ok(applyMove(s, 3, { type: 'draw' }));
    expect(s.hands[3]).toHaveLength(13);
    expect(s.turn).toBe(4);
    expect(s.color).toBe('green');
    expect(legalMoves(s, 4)).toContainEqual({ type: 'play', cardId: green7.id });
  });

  it('does not mix +2 and +4 in one stack', () => {
    const plus2 = card('draw2', 'red');
    const wild4 = card('wild4', null);
    const s = play(stackingState([[plus2, filler()], [wild4, filler()], [filler()], [filler()]]), 0, plus2);
    expect(legalMoves(s, 1).some(m => m.type === 'play')).toBe(false);
    const s4 = play(stackingState([[wild4, filler()], [plus2, filler()], [filler()], [filler()]]), 0, wild4, 'red');
    expect(legalMoves(s4, 1).some(m => m.type === 'play')).toBe(false);
  });

  it('goes back to normal play once the sum is drawn', () => {
    const plus2 = card('draw2', 'red');
    const red3 = card('number', 'red', 3);
    let s = play(stackingState([[plus2, filler()], [filler()], [red3, filler()], [filler()]]), 0, plus2);
    s = ok(applyMove(s, 1, { type: 'draw' }));
    expect(legalMoves(s, 2)).toContainEqual({ type: 'play', cardId: red3.id });
  });
});

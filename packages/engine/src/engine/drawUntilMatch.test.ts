import { applyMove, createGame, legalMoves, type GameState, type MoveResult } from './game';
import { card, makeState, mulberry32 } from './testUtils';

function ok(r: MoveResult): GameState {
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const draw = (s: GameState) => ok(applyMove(s, s.turn, { type: 'draw' }));

const green2 = card('number', 'green', 2);
const stateWith = (drawPile: ReturnType<typeof card>[], overrides: Partial<GameState> = {}) =>
  makeState({
    drawUntilMatch: true,
    discard: [green2],
    color: 'green',
    hands: [[card('number', 'red', 0), card('number', 'blue', 1)], [card('number', 'red', 3)], [], []],
    drawPile,
    ...overrides,
  });

describe('draw until you match', () => {
  it('starts with the rule from the room', () => {
    expect(
      createGame(4, mulberry32(1), {
        stacking: false,
        drawUntilMatch: true,
        jumpIn: false,
        challenge: false,
        swapTwist: false,
        chaoticCards: false,
      }).drawUntilMatch,
    ).toBe(true);
    expect(createGame(4, mulberry32(1)).drawUntilMatch).toBe(false);
  });

  it('keeps drawing past cards that do not fit and offers the first one that does', () => {
    const match = card('number', 'green', 9);
    const s = draw(stateWith([match, card('skip', 'blue'), card('number', 'red', 1)]));
    expect(s.hands[0]).toHaveLength(5);
    expect(s.drawnCardId).toBe(match.id);
    expect(s.turn).toBe(0);
    expect(s.lastAction).toEqual({ seat: 0, move: 'draw', count: 3 });
  });

  it('offers a single card without a count when the first draw fits', () => {
    const match = card('number', 'green', 9);
    const s = draw(stateWith([match]));
    expect(s.drawnCardId).toBe(match.id);
    expect(s.lastAction).toEqual({ seat: 0, move: 'draw' });
  });

  it('lets the player play the card or keep it, and keeping means drawing again', () => {
    const match = card('number', 'green', 9);
    const s = draw(stateWith([match]));
    const types = legalMoves(s, 0).map(m => m.type);
    expect(types).toContain('play');
    expect(types).toContain('draw');
    expect(types).not.toContain('pass');
  });

  it('passes the turn after playing the drawn card', () => {
    const match = card('number', 'green', 9);
    const s = ok(applyMove(draw(stateWith([match])), 0, { type: 'play', cardId: match.id }));
    expect(s.turn).toBe(1);
    expect(s.hands[0]).toHaveLength(2);
  });

  it('keeps the drawn card and loops again when the player draws instead of playing', () => {
    const first = card('number', 'green', 9);
    const second = card('number', 'green', 4);
    const s = draw(draw(stateWith([second, card('number', 'red', 7), first])));
    expect(s.hands[0]).toHaveLength(5);
    expect(s.drawnCardId).toBe(second.id);
    expect(s.hands[0].some(c => c.id === first.id)).toBe(true);
  });

  it('ends the turn when the deck runs out without a match', () => {
    const s = draw(stateWith([card('number', 'red', 7)], { discard: [green2] }));
    expect(s.drawnCardId).toBeNull();
    expect(s.turn).toBe(1);
  });

  it('still draws a single card when the rule is off', () => {
    const s = draw(
      stateWith([card('number', 'green', 9), card('number', 'red', 1)], { drawUntilMatch: false, jumpIn: false, challenge: false }),
    );
    expect(s.hands[0]).toHaveLength(3);
  });
});

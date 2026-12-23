import { applyMove, legalMoves, type GameState, type MoveResult } from './game';
import { card, makeState } from './testUtils';

function ok(r: MoveResult): GameState {
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

function uncalledLastCard(): GameState {
  const r1 = card('number', 'red', 1);
  return ok(
    applyMove(
      makeState({
        hands: [[r1, card('number', 'blue', 2)], [card('number', 'red', 8), card('number', 'red', 9), card('number', 'blue', 9)], [], []],
      }),
      0,
      { type: 'play', cardId: r1.id },
    ),
  );
}

it('a called last card cannot be caught', () => {
  const r1 = card('number', 'red', 1);
  const called = ok(applyMove(makeState({ hands: [[r1, card('number', 'blue', 2)], [], [], []] }), 0, { type: 'callLast' }));
  expect(called.saidLast[0]).toBe(true);
  expect(called.turn).toBe(0);
  const played = ok(applyMove(called, 0, { type: 'play', cardId: r1.id }));
  expect(played.catchable).toEqual([]);
  expect(played.saidLast[0]).toBe(false);
});

it('an uncalled last card opens a catch for others only', () => {
  const s = uncalledLastCard();
  expect(s.catchable).toEqual([0]);
  expect(legalMoves(s, 2)).toContainEqual({ type: 'catch' });
  expect(legalMoves(s, 0)).not.toContainEqual({ type: 'catch' });
  const caught = ok(applyMove(s, 2, { type: 'catch' }));
  expect(caught.hands[0]).toHaveLength(3);
  expect(caught.catchable).toEqual([]);
  expect(caught.lastAction).toEqual({ seat: 2, move: 'catch', target: 0 });
});

it('the next play closes the window', () => {
  const s = uncalledLastCard();
  const next = ok(applyMove(s, 1, { type: 'play', cardId: s.hands[1][0].id }));
  expect(next.catchable).toEqual([]);
});

it('a voluntary draw closes the window', () => {
  const next = ok(applyMove(uncalledLastCard(), 1, { type: 'draw' }));
  expect(next.catchable).toEqual([]);
});

it('a forced draw does not close the window', () => {
  const d2 = card('draw2', 'red');
  const next = ok(applyMove(makeState({ hands: [[d2, card('number', 'blue', 2)], [], [], []] }), 0, { type: 'play', cardId: d2.id }));
  expect(next.catchable).toEqual([0]);
  expect(next.hands[1]).toHaveLength(2);
});

it('a late call closes the window', () => {
  const next = ok(applyMove(uncalledLastCard(), 0, { type: 'callLast' }));
  expect(next.catchable).toEqual([]);
});

it('drawing resets an earlier call', () => {
  const s = makeState({
    saidLast: [true, false, false, false],
    drawPile: [card('number', 'green', 2)],
    hands: [[card('number', 'blue', 1), card('number', 'blue', 2)], [], [], []],
  });
  const next = ok(applyMove(s, 0, { type: 'draw' }));
  expect(next.saidLast[0]).toBe(false);
});

it('forgets the call once the caller is dealt more cards', () => {
  const state = makeState({ saidLast: [true, false, false, false], turn: 0 });
  const result = applyMove(state, 0, { type: 'draw' }, () => 0.5);
  expect(result.ok && result.state.saidLast[0]).toBe(false);
});

import type { CardKind } from '@lastcard/shared';
import { applyMove, legalMoves, type GameState, type MoveResult } from './game';
import { card, makeState } from './testUtils';

function ok(r: MoveResult): GameState {
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

it('rejects an illegal move and leaves state alone', () => {
  const s = makeState({ hands: [[card('number', 'green', 7)], [], [], []] });
  const before = structuredClone(s);
  expect(applyMove(s, 0, { type: 'play', cardId: s.hands[0][0].id }).ok).toBe(false);
  expect(applyMove(s, 1, { type: 'draw' }).ok).toBe(false);
  expect(s).toEqual(before);
});

it('plays a number card', () => {
  const r7 = card('number', 'red', 7);
  const s = makeState({ hands: [[r7, card('number', 'blue', 1)], [], [], []] });
  const before = structuredClone(s);
  const next = ok(applyMove(s, 0, { type: 'play', cardId: r7.id }));
  expect(next.discard.at(-1)).toEqual(r7);
  expect(next.hands[0]).toHaveLength(1);
  expect(next.turn).toBe(1);
  expect(next.turnCount).toBe(1);
  expect(next.lastAction).toEqual({ seat: 0, move: 'play', card: r7 });
  expect(s).toEqual(before);
});

it.each([
  ['skip', 2, 1],
  ['reverse', 3, -1],
] as [CardKind, number, number][])('%s moves turn to seat %i with direction %i', (kind, turn, direction) => {
  const c = card(kind, 'red');
  const next = ok(applyMove(makeState({ hands: [[c, card('number', 'blue', 1)], [], [], []] }), 0, { type: 'play', cardId: c.id }));
  expect(next.turn).toBe(turn);
  expect(next.direction).toBe(direction);
});

it('draw two makes the next seat draw 2 and skips it', () => {
  const c = card('draw2', 'red');
  const next = ok(applyMove(makeState({ hands: [[c, card('number', 'blue', 1)], [], [], []] }), 0, { type: 'play', cardId: c.id }));
  expect(next.hands[1]).toHaveLength(2);
  expect(next.turn).toBe(2);
});

it('wild four sets color, gives 4, skips', () => {
  const c = card('wild4', null);
  const next = ok(
    applyMove(makeState({ hands: [[c, card('number', 'blue', 1)], [], [], []] }), 0, { type: 'play', cardId: c.id, chosenColor: 'green' }),
  );
  expect(next.color).toBe('green');
  expect(next.hands[1]).toHaveLength(4);
  expect(next.turn).toBe(2);
});

it('wraps backwards with direction -1', () => {
  const c = card('number', 'red', 2);
  const next = ok(
    applyMove(makeState({ direction: -1, hands: [[c, card('number', 'blue', 1)], [], [], []] }), 0, { type: 'play', cardId: c.id }),
  );
  expect(next.turn).toBe(3);
});

it('passes the turn after drawing an unplayable card', () => {
  const s = makeState({ drawPile: [card('number', 'green', 2)], hands: [[card('number', 'blue', 9)], [], [], []] });
  const next = ok(applyMove(s, 0, { type: 'draw' }));
  expect(next.hands[0]).toHaveLength(2);
  expect(next.turn).toBe(1);
  expect(next.drawnCardId).toBeNull();
});

it('keeps the turn after drawing a playable card, then pass moves on', () => {
  const drawn = card('number', 'red', 2);
  const s = makeState({ drawPile: [drawn], hands: [[card('number', 'blue', 9)], [], [], []] });
  const afterDraw = ok(applyMove(s, 0, { type: 'draw' }));
  expect(afterDraw.turn).toBe(0);
  expect(afterDraw.drawnCardId).toBe(drawn.id);
  const afterPass = ok(applyMove(afterDraw, 0, { type: 'pass' }));
  expect(afterPass.turn).toBe(1);
  expect(afterPass.drawnCardId).toBeNull();
  const afterPlay = ok(applyMove(afterDraw, 0, { type: 'play', cardId: drawn.id }));
  expect(afterPlay.discard.at(-1)).toEqual(drawn);
  expect(afterPlay.turn).toBe(1);
});

it('reshuffles the discard when the pile is empty', () => {
  const top = card('number', 'red', 5);
  const s = makeState({
    drawPile: [],
    discard: [card('number', 'blue', 1), card('number', 'blue', 2), top],
    hands: [[card('number', 'green', 9)], [], [], []],
  });
  const next = ok(applyMove(s, 0, { type: 'draw' }));
  expect(next.discard).toEqual([top]);
  expect(next.drawPile.length + next.hands[0].length).toBe(3);
});

it('survives both piles being empty', () => {
  const s = makeState({ drawPile: [], discard: [card('number', 'red', 5)], hands: [[card('number', 'green', 9)], [], [], []] });
  const next = ok(applyMove(s, 0, { type: 'draw' }));
  expect(next.hands[0]).toHaveLength(1);
  expect(next.turn).toBe(1);
});

it('declares the winner and ends all moves', () => {
  const last = card('number', 'red', 3);
  const next = ok(applyMove(makeState({ hands: [[last], [card('number', 'red', 1)], [], []] }), 0, { type: 'play', cardId: last.id }));
  expect(next.winner).toBe(0);
  expect([0, 1, 2, 3].flatMap(seat => legalMoves(next, seat))).toEqual([]);
});

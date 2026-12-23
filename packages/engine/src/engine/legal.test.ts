import { createGame, legalMoves } from './game';
import { card, makeState, mulberry32 } from './testUtils';

it('deals 7 to each seat and starts on a number card', () => {
  const s = createGame(4, mulberry32(7));
  expect(s.hands.map(h => h.length)).toEqual([7, 7, 7, 7]);
  expect(s.discard).toHaveLength(1);
  expect(s.discard[0].kind).toBe('number');
  expect(s.color).toBe(s.discard[0].color);
  expect(s.turn).toBe(1);
  expect(s.drawPile.length + s.discard.length + 28).toBe(108);
});

it('deals an 8-seat game from a single deck', () => {
  const s = createGame(8, mulberry32(7));
  expect(s.hands.map(h => h.length)).toEqual([7, 7, 7, 7, 7, 7, 7, 7]);
  expect(s.drawPile).toHaveLength(108 - 56 - 1);
});

it('allows matching color, matching number and wilds in four colors', () => {
  const red9 = card('number', 'red', 9),
    blue5 = card('number', 'blue', 5),
    green7 = card('number', 'green', 7),
    wild = card('wild', null);
  const moves = legalMoves(makeState({ hands: [[red9, blue5, green7, wild], [], [], []] }), 0);
  const plays = moves.flatMap(m => (m.type === 'play' ? [m.cardId] : []));
  expect(plays.toSorted()).toEqual([red9.id, blue5.id, wild.id, wild.id, wild.id, wild.id].toSorted());
  expect(moves).toContainEqual({ type: 'draw' });
  expect(moves).not.toContainEqual({ type: 'pass' });
});

it('matches action cards by kind', () => {
  const blueSkip = card('skip', 'blue');
  const s = makeState({ discard: [card('skip', 'red')], hands: [[blueSkip], [], [], []] });
  expect(legalMoves(s, 0)).toContainEqual({ type: 'play', cardId: blueSkip.id });
});

it('follows the chosen color after a wild', () => {
  const g = card('number', 'green', 2);
  const s = makeState({ discard: [card('wild', null)], color: 'green', hands: [[g], [], [], []] });
  expect(legalMoves(s, 0)).toContainEqual({ type: 'play', cardId: g.id });
});

it('allows wild draw four even when holding the current color', () => {
  const w4 = card('wild4', null);
  const s = makeState({ hands: [[card('number', 'red', 1), w4], [], [], []] });
  expect(legalMoves(s, 0)).toContainEqual({ type: 'play', cardId: w4.id, chosenColor: 'blue' });
});

it('after drawing offers only that card or pass', () => {
  const drawn = card('number', 'red', 3),
    other = card('number', 'red', 4);
  const s = makeState({ hands: [[other, drawn], [], [], []], drawnCardId: drawn.id });
  expect(legalMoves(s, 0)).toEqual(expect.arrayContaining([{ type: 'play', cardId: drawn.id }, { type: 'pass' }]));
  expect(legalMoves(s, 0)).not.toContainEqual({ type: 'play', cardId: other.id });
  expect(legalMoves(s, 0)).not.toContainEqual({ type: 'draw' });
});

it('gives other seats nothing when no catch is open', () => {
  expect(legalMoves(makeState({ hands: [[card('number', 'red', 1)], [], [], []] }), 2)).toEqual([]);
});

it('offers callLast only with exactly two cards on your turn', () => {
  const two = makeState({ hands: [[card('number', 'red', 1), card('number', 'blue', 1)], [], [], []] });
  expect(legalMoves(two, 0)).toContainEqual({ type: 'callLast' });
  const three = makeState({ hands: [[card('number', 'red', 1), card('number', 'blue', 1), card('number', 'blue', 2)], [], [], []] });
  expect(legalMoves(three, 0)).not.toContainEqual({ type: 'callLast' });
});

it('offers callLast only when one of the two cards can be played', () => {
  const stuck = makeState({ hands: [[card('number', 'blue', 1), card('number', 'green', 2)], [], [], []] });
  expect(legalMoves(stuck, 0)).not.toContainEqual({ type: 'callLast' });
  const drawn = card('number', 'red', 7);
  const drewAPlayableCard = makeState({ hands: [[card('number', 'blue', 1), drawn], [], [], []], drawnCardId: drawn.id });
  expect(legalMoves(drewAPlayableCard, 0)).toContainEqual({ type: 'callLast' });
});

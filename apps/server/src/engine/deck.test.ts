import { createDeck, shuffle } from './deck';
import { mulberry32 } from './testUtils';

it('builds the 108-card deck', () => {
  const deck = createDeck();
  expect(deck).toHaveLength(108);
  expect(new Set(deck.map(c => c.id)).size).toBe(108);
  for (const color of ['red', 'yellow', 'green', 'blue'] as const) {
    const ofColor = deck.filter(c => c.color === color);
    expect(ofColor).toHaveLength(25);
    expect(ofColor.filter(c => c.kind === 'number' && c.value === 0)).toHaveLength(1);
    for (let v = 1; v <= 9; v++) expect(ofColor.filter(c => c.value === v)).toHaveLength(2);
    for (const kind of ['skip', 'reverse', 'draw2'] as const) expect(ofColor.filter(c => c.kind === kind)).toHaveLength(2);
  }
  expect(deck.filter(c => c.kind === 'wild' && c.color === null)).toHaveLength(4);
  expect(deck.filter(c => c.kind === 'wild4' && c.color === null)).toHaveLength(4);
});

it('shuffle returns a permutation and leaves the input alone', () => {
  const input = [1, 2, 3, 4, 5];
  const out = shuffle(input, mulberry32(1));
  expect([...out].sort()).toEqual(input);
  expect(input).toEqual([1, 2, 3, 4, 5]);
});

import { createGame } from './game';
import { mulberry32 } from './testUtils';
import { gameViewFor } from './view';

it('shows only your own cards', () => {
  const s = createGame(4, mulberry32(3));
  const v = gameViewFor(s, 0);
  expect(Object.keys(v).toSorted()).toEqual([
    'canCallLast',
    'canCatch',
    'canChallenge',
    'canDraw',
    'canPass',
    'color',
    'counts',
    'direction',
    'drawPileCount',
    'drawnCardId',
    'hand',
    'jumpIn',
    'lastAction',
    'pendingDraw',
    'playable',
    'top',
    'traps',
    'turn',
    'winner',
  ]);
  expect(v.hand).toEqual(s.hands[0]);
  expect(v.counts).toEqual([7, 7, 7, 7]);
  expect(v.drawPileCount).toBe(s.drawPile.length);
});

it('lists each playable card once and mirrors the move flags', () => {
  const s = createGame(4, mulberry32(3));
  const v = gameViewFor(s, s.turn);
  expect(new Set(v.playable).size).toBe(v.playable.length);
  expect(v.canDraw).toBe(true);
  expect(v.canPass).toBe(false);
  expect(gameViewFor(s, (s.turn + 1) % 4).canDraw).toBe(false);
});

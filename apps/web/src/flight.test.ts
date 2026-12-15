import type { Card, GameView, LastAction } from '@lastcard/shared';
import { playToAnimate } from './flight';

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

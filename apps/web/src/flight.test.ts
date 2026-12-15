import type { Card, GameView, LastAction } from '@lastcard/shared';
import { drawsToAnimate, playToAnimate, revealedColour } from './flight';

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

const counted = (counts: number[], winner: number | null = null): GameView => ({ counts, winner }) as GameView;

it('flies one card to a player who drew one', () => {
  expect(drawsToAnimate(counted([7, 7, 7, 7]), counted([7, 8, 7, 7]))).toEqual([{ seat: 1, count: 1 }]);
});

it('flies two cards after a draw two', () => {
  expect(drawsToAnimate(counted([7, 7, 7, 7]), counted([6, 7, 9, 7]))).toEqual([{ seat: 2, count: 2 }]);
});

it('flies four cards after a wild draw four', () => {
  expect(drawsToAnimate(counted([7, 7, 7, 7]), counted([7, 7, 7, 11]))).toEqual([{ seat: 3, count: 4 }]);
});

it('flies no draws without a previous view', () => {
  expect(drawsToAnimate(null, counted([7, 7, 7, 7]))).toEqual([]);
});

it('flies no draws when a new round deals fresh hands', () => {
  expect(drawsToAnimate(counted([3, 1, 0, 5], 2), counted([7, 7, 7, 7]))).toEqual([]);
});

const wild: Card = { id: 7, kind: 'wild', color: null, value: null };
const wildPlayedBy = (seat: number): GameView => ({ ...game(wild, { seat, move: 'play', card: wild }), color: 'green' });

it("reveals another player's chosen colour", () => {
  expect(revealedColour(game(card(1), null), wildPlayedBy(2), 0)).toBe('green');
});

it('does not reveal your own chosen colour', () => {
  expect(revealedColour(game(card(1), null), wildPlayedBy(2), 2)).toBeNull();
});

it('reveals nothing for a coloured card', () => {
  expect(revealedColour(game(card(1), null), game(card(2), { seat: 2, move: 'play', card: card(2) }), 0)).toBeNull();
});

it('reveals nothing when the top card is unchanged', () => {
  expect(revealedColour(wildPlayedBy(2), wildPlayedBy(2), 0)).toBeNull();
});

it('reveals nothing without a previous view', () => {
  expect(revealedColour(null, wildPlayedBy(2), 0)).toBeNull();
});

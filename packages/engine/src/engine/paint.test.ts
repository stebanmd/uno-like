import type { Card } from '@lastcard/shared';
import { chooseMove } from '../bot';
import { createDeck } from './deck';
import { applyMove, legalMoves, topCard, type GameState } from './game';
import { card, makeState, mulberry32 } from './testUtils';
import { gameViewFor } from './view';

const paint = () => card('paint', null);
const filler = () => card('number', 'yellow', 9);
const play = (s: GameState, seat: number, c: Card) => {
  const result = applyMove(s, seat, { type: 'play', cardId: c.id }, mulberry32(7));
  if (!result.ok) throw new Error(result.error);
  return result.state;
};
const spilled = (hand: Card[] = [filler()], overrides: Partial<GameState> = {}) => {
  const bucket = paint();
  return play(makeState({ hands: [[bucket, filler()], hand, [filler()], [filler()]], ...overrides }), 0, bucket);
};

it('is in the deck twice, only with the Chaotic Cards rule', () => {
  expect(createDeck(false, true).filter(c => c.kind === 'paint')).toHaveLength(2);
  expect(createDeck().filter(c => c.kind === 'paint')).toHaveLength(0);
});

it('turns the colour white, leaves the top card and goes back to the deck', () => {
  const top = card('number', 'red', 5);
  const s = spilled([filler()], { discard: [top] });
  expect(s.color).toBeNull();
  expect(topCard(s)).toEqual(top);
  expect(s.drawPile.filter(c => c.kind === 'paint')).toHaveLength(1);
  expect(s.turn).toBe(1);
});

it('lets the next player play any colour, which becomes the colour again', () => {
  const blue = card('number', 'blue', 2);
  const s = spilled([blue, card('number', 'green', 3)]);
  expect(legalMoves(s, 1).filter(m => m.type === 'play')).toHaveLength(2);
  expect(play(s, 1, blue).color).toBe('blue');
});

it('stays white when the next player draws', () => {
  const s = spilled();
  const drawn = applyMove(s, 1, { type: 'draw' }, mulberry32(7));
  expect(drawn.ok && drawn.state.color).toBeNull();
});

it('makes a +4 a bluff for anyone holding a coloured card', () => {
  const wild4 = card('wild4', null);
  const s = spilled([wild4, filler()], { challenge: true });
  const result = applyMove(s, 1, { type: 'play', cardId: wild4.id, chosenColor: 'red' }, mulberry32(7));
  expect(result.ok && result.state.challengeable?.bluff).toBe(true);
});

it('is never picked over a wild by mistake: a bot on a white table plays a coloured card', () => {
  const blue = card('number', 'blue', 2);
  const s = spilled([card('wild', null), blue]);
  expect(chooseMove(gameViewFor(s, 1), () => 0.9)).toEqual({ type: 'play', cardId: blue.id });
});

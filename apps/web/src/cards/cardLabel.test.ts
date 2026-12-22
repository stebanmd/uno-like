import type { Card, SeatView } from '@lastcard/shared';
import { cardLabel } from './cardLabel';
import { describeAction } from '../table/describeAction';

const c = (kind: Card['kind'], color: Card['color'], value: number | null = null): Card => ({ id: 1, kind, color, value });
const seat = (name: string): SeatView => ({ name, bot: false, takenOver: false, connected: true });

it('labels every kind of card', () => {
  expect(cardLabel(c('number', 'red', 7))).toBe('red 7');
  expect(cardLabel(c('skip', 'blue'))).toBe('blue skip');
  expect(cardLabel(c('reverse', 'green'))).toBe('green reverse');
  expect(cardLabel(c('draw2', 'yellow'))).toBe('yellow draw two');
  expect(cardLabel(c('wild', null))).toBe('wild');
  expect(cardLabel(c('wild4', null))).toBe('wild draw four');
});

it('describes every kind of action', () => {
  const seats = [seat('Ana'), seat('Bea')];
  expect(describeAction({ seat: 0, move: 'play', card: c('number', 'red', 7) }, seats)).toBe('Ana played red 7');
  expect(describeAction({ seat: 0, move: 'draw' }, seats)).toBe('Ana drew a card');
  expect(describeAction({ seat: 0, move: 'pass' }, seats)).toBe('Ana kept their card');
  expect(describeAction({ seat: 0, move: 'callLast' }, seats)).toBe('Ana called LAST CARD!');
  expect(describeAction({ seat: 1, move: 'catch', target: 0 }, seats)).toBe('Bea caught Ana: +2 cards');
  const bluffCaught = { seat: 1, move: 'challenge', target: 0, bluff: true, count: 4 } as const;
  expect(describeAction(bluffCaught, seats)).toBe('Bea caught Ana bluffing: Ana draws 4');
  expect(describeAction(bluffCaught, [{ ...seats[0], name: 'You' }, seats[1]])).toBe('Bea caught you bluffing: you draw 4');
});

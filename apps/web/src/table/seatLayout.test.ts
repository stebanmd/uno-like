import { clockHours, seatPosition } from './seatLayout';

it('seats three opponents at 9, 12 and 3', () => expect(clockHours(3)).toEqual([9, 12, 3]));
it('seats four opponents at 9, 10:30, 1:30 and 3', () => expect(clockHours(4)).toEqual([9, 10.5, 1.5, 3]));
it('seats five opponents at 9, 10:30, 12, 1:30 and 3', () => expect(clockHours(5)).toEqual([9, 10.5, 12, 1.5, 3]));
it('seats six opponents evenly from 9 to 3', () => expect(clockHours(6)).toEqual([9, 10.2, 11.4, 12.6, 1.8, 3]));
it('seats seven opponents on every hour from 9 to 3', () => expect(clockHours(7)).toEqual([9, 10, 11, 12, 1, 2, 3]));

it('puts 9 and 3 level with each other and mirrored', () => {
  const left = seatPosition(0, 3);
  const right = seatPosition(2, 3);
  expect(left.y).toBeCloseTo(right.y);
  expect(left.x + right.x).toBeCloseTo(100);
});

it('puts 12 at the top centre, above everyone else', () => {
  const top = seatPosition(1, 3);
  expect(top.x).toBeCloseTo(50);
  expect(top.y).toBeLessThan(seatPosition(0, 3).y);
});

it('puts 10:30 between 9 and 12', () => {
  const [nine, tenThirty, twelve] = [0, 1, 2].map(i => seatPosition(i, 5));
  expect(tenThirty.x).toBeGreaterThan(nine.x);
  expect(tenThirty.x).toBeLessThan(twelve.x);
  expect(tenThirty.y).toBeLessThan(nine.y);
  expect(tenThirty.y).toBeGreaterThan(twelve.y);
});

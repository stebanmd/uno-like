const HOURS: Record<number, number[]> = {
  3: [9, 12, 3],
  4: [9, 10.5, 1.5, 3],
  5: [9, 10.5, 12, 1.5, 3],
  6: [9, 10.2, 11.4, 12.6, 1.8, 3],
  7: [9, 10, 11, 12, 1, 2, 3],
};

const CENTRE = { x: 50, y: 58 };
const RADIUS = { x: 36, y: 46 };

export function clockHours(count: number): number[] {
  return HOURS[count];
}

export function seatPosition(index: number, count: number): { x: number; y: number } {
  const angle = (clockHours(count)[index] / 12) * 2 * Math.PI;
  return { x: CENTRE.x + RADIUS.x * Math.sin(angle), y: CENTRE.y - RADIUS.y * Math.cos(angle) };
}

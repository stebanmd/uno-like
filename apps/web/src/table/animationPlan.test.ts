import { DEAL_GAP_MS, type Card, type GameView, type LastAction } from '@lastcard/shared';
import { planAnimations } from './animationPlan';

const card = (id: number, kind: Card['kind'] = 'number'): Card => ({ id, kind, color: kind === 'wild4' ? null : 'red', value: null });
const view = (lastAction: LastAction | null, more: Partial<GameView> = {}): GameView =>
  ({ top: card(1), lastAction, counts: [5, 5, 5, 5], turn: 0, direction: 1, winner: null, color: 'red', hand: [], ...more }) as GameView;

it('deals every card one after another, starting left of you, with no seat on turn', () => {
  const plan = planAnimations(null, view(null), 0);
  expect(plan.draws).toHaveLength(28);
  expect(plan.draws.slice(0, 2)).toEqual([
    { seat: 1, delay: 0 },
    { seat: 2, delay: DEAL_GAP_MS },
  ]);
  expect(plan.turnHold).toMatchObject({ seat: null });
});

it('keeps the turn on the drawing seat until the card lands', () => {
  const plan = planAnimations(view(null), view({ seat: 0, move: 'draw' }, { counts: [6, 5, 5, 5], turn: 1 }), 0);
  expect(plan.draws.map(d => d.seat)).toEqual([0]);
  expect(plan.turnHold).toMatchObject({ seat: 0 });
  expect(plan.drawShout).toBeNull();
});

it('leaves the turn frame alone when the turn did not change', () => {
  const plan = planAnimations(view(null), view({ seat: 0, move: 'draw' }, { counts: [6, 5, 5, 5] }), 0);
  expect(plan.turnHold).toBeUndefined();
});

it('shouts the +4 first and sends the trap cards after the trap closes', () => {
  const plus4 = card(2, 'wild4');
  const next = view({ seat: 0, move: 'play', card: plus4, sprung: 1 }, { top: plus4, counts: [4, 11, 5, 5], turn: 2 });
  const plan = planAnimations(view(null), next, 0);
  expect(plan.drawShout?.mark).toBe('+4');
  expect(plan.trap).toMatchObject({ seat: 1, count: 2 });
  const delays = plan.draws.map(d => d.delay);
  expect(delays).toHaveLength(6);
  expect(delays[4]).toBeGreaterThan(plan.trap!.delay);
  expect(delays[3]).toBeLessThan(plan.trap!.delay);
});

it('shouts every seat a TNT hit', () => {
  const tnt = card(3, 'tnt');
  const next = view({ seat: 0, move: 'play', card: tnt, blast: [0, 2, 1, 0] }, { counts: [4, 7, 6, 5], turn: 1 });
  const plan = planAnimations(view(null), next, 0);
  expect(plan.blast?.shouts).toEqual([
    { seat: 1, mark: '+2' },
    { seat: 2, mark: '+1' },
  ]);
});

it('moves both hands for a swap', () => {
  const swap = card(4, 'swap');
  const next = view({ seat: 0, move: 'play', card: swap, target: 2 }, { top: swap, counts: [3, 5, 4, 5], turn: 1 });
  const plan = planAnimations(view(null, { counts: [5, 5, 3, 5] }), next, 0);
  expect(plan.handMoves?.counts).toEqual([4, 5, 3, 5]);
  expect(plan.handMoves?.flights.filter(f => f.from === 0)).toHaveLength(4);
  expect(plan.draws).toEqual([]);
});

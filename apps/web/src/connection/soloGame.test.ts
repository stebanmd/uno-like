import { DEFAULT_RULES, type RoomView } from '@lastcard/shared';
import { startSolo } from './soloGame';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function play(opponents: number) {
  const views: RoomView[] = [];
  const notices: string[] = [];
  const game = startSolo({
    name: 'Ana',
    rules: DEFAULT_RULES,
    opponents,
    onRoom: view => views.push(view),
    onNotice: text => notices.push(text),
  });
  return { game, notices, latest: () => views.at(-1)! };
}

it('deals to you and the number of bots chosen', () => {
  const { game, latest } = play(5);
  expect(latest().seats.map(s => s.bot)).toEqual([false, true, true, true, true, true]);
  expect(latest().game!.hand).toHaveLength(7);
  game.dispose();
});

it('lets the bots play until it is your turn, with no turn timer', () => {
  const { game, latest } = play(3);
  vi.advanceTimersByTime(60_000);
  expect(latest().game!.turn).toBe(latest().you);
  expect(latest().turnMsLeft).toBeNull();
  game.dispose();
});

it('reports a refused move as a notice', () => {
  const { game, notices } = play(3);
  game.move({ type: 'play', cardId: -1 });
  expect(notices).toHaveLength(1);
  game.dispose();
});

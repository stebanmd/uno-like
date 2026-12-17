import type { Phase, RoomView } from '@lastcard/shared';
import { loadStats, recordRound, roundResult } from './stats';

function room(phase: Phase, winner: number | null, you = 0): RoomView {
  return {
    code: 'ABCD',
    you,
    hostSeat: 0,
    seats: [],
    phase,
    game: phase === 'lobby' ? null : ({ winner } as RoomView['game']),
    turnEndsAt: null,
    turnMs: 15000,
    turnMsLeft: null,
    rules: { stacking: false, drawUntilMatch: false },
  };
}

describe('round result', () => {
  it('is a win when your seat wins the round', () => expect(roundResult('playing', room('finished', 0))).toBe('win'));
  it('is a loss when another seat wins the round', () => expect(roundResult('playing', room('finished', 2))).toBe('loss'));
  it('is nothing while the round goes on', () => expect(roundResult('playing', room('playing', null))).toBeNull());
  it('is nothing when the page opens on a finished round', () => expect(roundResult(undefined, room('finished', 0))).toBeNull());
  it('is nothing when the round stays finished', () => expect(roundResult('finished', room('finished', 0))).toBeNull());
  it('is nothing after leaving the room', () => expect(roundResult('playing', null)).toBeNull());
});

describe('saved stats', () => {
  let store: Map<string, string>;
  beforeEach(() => {
    store = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('start empty', () => expect(loadStats()).toEqual({ wins: 0, losses: 0 }));

  it('count each win and loss', () => {
    recordRound('win');
    recordRound('loss');
    recordRound('win');
    expect(loadStats()).toEqual({ wins: 2, losses: 1 });
  });

  it('start over when the saved value is broken', () => {
    store.set('lc.stats', '{not json');
    expect(loadStats()).toEqual({ wins: 0, losses: 0 });
    store.set('lc.stats', '{"wins":"many"}');
    expect(loadStats()).toEqual({ wins: 0, losses: 0 });
  });
});

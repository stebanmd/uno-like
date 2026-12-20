import type { Phase, RoomView } from '@lastcard/shared';
import type { SeatView } from '@lastcard/shared';
import { loadRivals, loadStats, recordRivals, recordRound, roundResult } from './stats';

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
    jumpInMsLeft: null,
    startMsLeft: null,
    rules: { stacking: false, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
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

const seat = (name: string, bot: boolean): SeatView => ({ name, bot, takenOver: false, connected: true });

describe('saved rivals', () => {
  let store: Map<string, string>;
  const table = [seat('Steban', false), seat('Kira', true), seat('Rita', true)];
  beforeEach(() => {
    store = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('start empty', () => expect(loadRivals()).toEqual([]));

  it('count every opponent as played and only the winner as a win', () => {
    recordRivals(table, 0, 1);
    expect(loadRivals()).toEqual([
      { name: 'Kira', bot: true, played: 1, wins: 1 },
      { name: 'Rita', bot: true, played: 1, wins: 0 },
    ]);
  });

  it('give nobody a win when you win', () => {
    recordRivals(table, 0, 0);
    expect(loadRivals().map(r => r.wins)).toEqual([0, 0]);
  });

  it('add up over several rounds', () => {
    recordRivals(table, 0, 1);
    recordRivals(table, 0, 1);
    recordRivals(table, 0, 2);
    expect(loadRivals()).toEqual([
      { name: 'Kira', bot: true, played: 3, wins: 2 },
      { name: 'Rita', bot: true, played: 3, wins: 1 },
    ]);
  });

  it('keep a human named like a bot apart from the bot', () => {
    recordRivals(table, 0, 1);
    recordRivals([seat('Steban', false), seat('Kira', false)], 0, 1);
    expect(loadRivals().filter(r => r.name === 'Kira')).toEqual([
      { name: 'Kira', bot: true, played: 1, wins: 1 },
      { name: 'Kira', bot: false, played: 1, wins: 1 },
    ]);
  });

  it('start over when the saved value is broken', () => {
    store.set('lc.rivals', '{not json');
    expect(loadRivals()).toEqual([]);
    store.set('lc.rivals', '{"name":"Kira"}');
    expect(loadRivals()).toEqual([]);
    store.set('lc.rivals', '[{"name":"Kira"},null,{"name":"Rita","bot":true,"played":"x","wins":2}]');
    expect(loadRivals()).toEqual([{ name: 'Rita', bot: true, played: 0, wins: 2 }]);
  });
});

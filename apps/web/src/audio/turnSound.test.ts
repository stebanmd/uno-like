import type { Card, GameView, LastAction, Phase, RoomView } from '@lastcard/shared';
import { loadMuted, saveMuted } from '../identity';
import { turnSound } from './turnSound';

const view = (turn: number, phase: Phase = 'playing', you = 0): RoomView => ({ you, phase, game: { turn } as GameView }) as RoomView;

const skip: Card = { id: 8, kind: 'skip', color: 'red', value: null };
const skipped = (from: number, turn: number): RoomView =>
  ({
    you: 0,
    phase: 'playing',
    game: {
      turn,
      top: skip,
      lastAction: { seat: from, move: 'play', card: skip },
      counts: [5, 5, 5, 5],
      direction: 1,
      winner: null,
    } as GameView,
  }) as RoomView;
const before = (turn: number): RoomView =>
  ({ you: 0, phase: 'playing', game: { turn, top: { ...skip, id: 1, kind: 'number', value: 3 } } as GameView }) as RoomView;

it('chimes when the turn passes to you', () => expect(turnSound(view(3), view(0))).toEqual([{ sfx: 'yourTurn', delayMs: 0 }]));
it('ticks when the turn passes to someone else', () => expect(turnSound(view(0), view(1))).toEqual([{ sfx: 'tick', delayMs: 0 }]));
it('stays quiet when the turn does not change', () => expect(turnSound(view(1), view(1))).toEqual([]));
it('stays quiet once the round is over', () => expect(turnSound(view(1), view(0, 'finished'))).toEqual([]));
it('chimes when you open a round', () => expect(turnSound(null, view(0))).toEqual([{ sfx: 'yourTurn', delayMs: 0 }]));
it('stays quiet when someone else opens a round', () => expect(turnSound(view(2, 'lobby'), view(1))).toEqual([]));
it('says no when the played skip lands', () => expect(turnSound(before(0), skipped(0, 2))).toEqual([{ sfx: 'skip', delayMs: 350 }]));
it('chimes your turn after the skip pulse ends', () =>
  expect(turnSound(before(2), skipped(2, 0))).toEqual([
    { sfx: 'skip', delayMs: 350 },
    { sfx: 'yourTurn', delayMs: 950 },
  ]));

const shouted = (lastAction: LastAction): RoomView => ({ you: 0, phase: 'playing', game: { turn: 1, lastAction } as GameView }) as RoomView;
const quiet = shouted({ seat: 1, move: 'draw' });

it('sounds the alarm when someone else calls last card', () =>
  expect(turnSound(quiet, shouted({ seat: 2, move: 'callLast' }))).toEqual([{ sfx: 'lastCard', delayMs: 0 }]));
it('stays quiet when you call last card', () => expect(turnSound(quiet, shouted({ seat: 0, move: 'callLast' }))).toEqual([]));
it('blows the whistle for any catch', () =>
  expect(turnSound(quiet, shouted({ seat: 0, move: 'catch', target: 1 }))).toEqual([{ sfx: 'whistle', delayMs: 0 }]));

const ended = (winner: number, phase: Phase = 'finished'): RoomView =>
  ({ you: 0, phase, game: { turn: 1, winner } as GameView }) as RoomView;

it('cheers when you win the round', () => expect(turnSound(view(0), ended(0))).toEqual([{ sfx: 'victory', delayMs: 0 }]));
it('commiserates when someone else wins', () => expect(turnSound(view(0), ended(2))).toEqual([{ sfx: 'defeat', delayMs: 0 }]));
it('stays quiet while the round stays over', () => expect(turnSound(ended(2), ended(2))).toEqual([]));

describe('mute preference', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('is off by default', () => expect(loadMuted()).toBe(false));
  it('remembers muting', () => {
    saveMuted(true);
    expect(loadMuted()).toBe(true);
  });
  it('remembers unmuting', () => {
    saveMuted(true);
    saveMuted(false);
    expect(loadMuted()).toBe(false);
  });
});

import type { GameView, Phase, RoomView } from '@lastcard/shared';
import { loadMuted, saveMuted } from '../identity';
import { turnSound } from './turnSound';

const view = (turn: number, phase: Phase = 'playing', you = 0): RoomView =>
  ({ you, phase, game: { turn } as GameView }) as RoomView;

it('chimes when the turn passes to you', () => expect(turnSound(view(3), view(0))).toBe('yourTurn'));
it('ticks when the turn passes to someone else', () => expect(turnSound(view(0), view(1))).toBe('tick'));
it('stays quiet when the turn does not change', () => expect(turnSound(view(1), view(1))).toBeNull());
it('stays quiet once the round is over', () => expect(turnSound(view(1), view(0, 'finished'))).toBeNull());
it('chimes when you open a round', () => expect(turnSound(null, view(0))).toBe('yourTurn'));
it('stays quiet when someone else opens a round', () => expect(turnSound(view(2, 'lobby'), view(1))).toBeNull());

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

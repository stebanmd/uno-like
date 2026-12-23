import {
  FUSE_MS,
  RESULT_DELAY_MS,
  timeline,
  TRAP_SHOUT_MS,
  TRAP_SNAP_MS,
  type Card,
  type GameView,
  type LastAction,
  type Phase,
  type RoomView,
} from '@lastcard/shared';
import { loadMuted, saveMuted } from '../connection/identity';
import { turnSound } from './turnSound';

const opening: Card = { id: 1, kind: 'number', color: 'red', value: 3 };
const passed: LastAction = { seat: 3, move: 'pass' };
const view = (turn: number, phase: Phase = 'playing', lastAction: LastAction | null = passed): RoomView =>
  ({ you: 0, phase, game: { turn, top: opening, counts: [5, 5, 5, 5], winner: null, lastAction } as GameView }) as RoomView;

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
const before = (turn: number): RoomView => view(turn);
const quietBeforeCatch = () => view(1, 'playing', { seat: 1, move: 'draw' });

it('chimes when the turn passes to you', () => expect(turnSound(view(3), view(0))).toEqual([{ sfx: 'yourTurn', delayMs: 0 }]));
it('ticks when the turn passes to someone else', () => expect(turnSound(view(0), view(1))).toEqual([{ sfx: 'tick', delayMs: 0 }]));
it('stays quiet when the turn does not change', () => expect(turnSound(view(1), view(1))).toEqual([]));
it('stays quiet once the round is over', () => expect(turnSound(view(1), view(0, 'finished'))).toEqual([]));
it('chimes when you open a round, once the cards are dealt', () =>
  expect(turnSound(null, view(0, 'playing', null))).toEqual([{ sfx: 'yourTurn', delayMs: timeline({ type: 'deal', seats: 4 }).endsAt }]));
it('stays quiet when someone else opens a round', () => expect(turnSound(view(2, 'lobby'), view(1, 'playing', null))).toEqual([]));
it('says no when the played skip lands', () => expect(turnSound(before(0), skipped(0, 2))).toEqual([{ sfx: 'skip', delayMs: 350 }]));
it('chimes your turn after the skip pulse ends', () =>
  expect(turnSound(before(2), skipped(2, 0))).toEqual([
    { sfx: 'skip', delayMs: 350 },
    { sfx: 'yourTurn', delayMs: 950 },
  ]));

const reverse: Card = { id: 9, kind: 'reverse', color: 'red', value: null };
const reversed = (from: number, turn: number): RoomView =>
  ({
    you: 0,
    phase: 'playing',
    game: {
      turn,
      top: reverse,
      lastAction: { seat: from, move: 'play', card: reverse },
      counts: [5, 5, 5, 5],
      direction: -1,
      winner: null,
    } as GameView,
  }) as RoomView;

it('swooshes when a reverse lands, then chimes your turn once the spinner settles', () =>
  expect(turnSound(before(1), reversed(1, 0))).toEqual([
    { sfx: 'reverse', delayMs: 350 },
    { sfx: 'yourTurn', delayMs: 950 },
  ]));

const handsMoved = (kind: 'swap' | 'twist', turn: number): RoomView => {
  const top: Card = { id: 10, kind, color: 'red', value: null };
  return {
    you: 0,
    phase: 'playing',
    game: {
      turn,
      top,
      lastAction: { seat: 1, move: 'play', card: top, target: 3 },
      counts: [5, 4, 5, 5],
      direction: 1,
      winner: null,
    } as GameView,
  } as RoomView;
};

it('whooshes across the table when a swap lands', () =>
  expect(turnSound(before(1), handsMoved('swap', 2))).toEqual([
    { sfx: 'swap', delayMs: 350 },
    { sfx: 'tick', delayMs: 1000 },
  ]));

it('spins a whoosh round the table when a twist lands', () =>
  expect(turnSound(before(1), handsMoved('twist', 2))).toEqual([
    { sfx: 'twist', delayMs: 350 },
    { sfx: 'tick', delayMs: 1000 },
  ]));

const chaosPlayed = (kind: 'tnt' | 'trap' | 'paint', extra: Partial<LastAction> = {}): RoomView => {
  const card: Card = { id: 30, kind, color: null, value: null };
  return {
    you: 0,
    phase: 'playing',
    game: {
      turn: 2,
      top: opening,
      lastAction: { seat: 1, move: 'play', card, ...extra },
      counts: kind === 'tnt' ? [7, 5, 9, 5] : [5, 4, 5, 5],
      direction: 1,
      winner: null,
    } as GameView,
  } as RoomView;
};

it('lights the fuse as a TNT lands so it bangs as the cards fly', () => {
  const blastAt = timeline({ type: 'play', kind: 'tnt', draws: 0, reveal: false, blast: 4 }).blastAt!;
  expect(turnSound(before(1), chaosPlayed('tnt', { blast: [2, 1, 4, 0] }))).toContainEqual({ sfx: 'tnt', delayMs: blastAt - FUSE_MS });
});

it('cocks the trap as it lands on the draw pile', () =>
  expect(turnSound(before(1), chaosPlayed('trap'))).toContainEqual({ sfx: 'trapSet', delayMs: 350 }));

it('splats as the paint bucket lands', () =>
  expect(turnSound(before(1), chaosPlayed('paint'))).toContainEqual({ sfx: 'paint', delayMs: 350 }));

it('snaps the trap on whoever draws into it', () => {
  const fell = view(2, 'playing', { seat: 1, move: 'draw', count: 4, sprung: 1 });
  fell.game!.counts = [5, 9, 5, 5];
  expect(turnSound(before(1), fell)).toContainEqual({
    sfx: 'trapSnap',
    delayMs: timeline({ type: 'draw', count: 4, trap: 2 }).trapAt! + TRAP_SNAP_MS,
  });
});

it('snaps the trap on a catch, after the whistle', () =>
  expect(turnSound(quietBeforeCatch(), view(1, 'playing', { seat: 0, move: 'catch', target: 2, sprung: 2, count: 5 }))).toEqual([
    { sfx: 'whistle', delayMs: 0 },
    { sfx: 'trapSnap', delayMs: timeline({ type: 'catch', count: 5, trap: 2 }).trapAt! + TRAP_SNAP_MS },
  ]));

const blue2: Card = { id: 20, kind: 'number', color: 'blue', value: 2 };
const twin: Card = { id: 21, kind: 'number', color: 'blue', value: 2 };
const onTable = (top: Card, jumpInMsLeft: number | null): RoomView =>
  ({ ...view(1), jumpInMsLeft, game: { ...view(1).game!, top } }) as RoomView;

describe('jump in', () => {
  it('plays the riser for as long as you can jump in', () =>
    expect(turnSound(onTable(opening, null), onTable(blue2, 1200))).toContainEqual({ sfx: 'jumpIn', delayMs: 0, durationMs: 1200 }));
  it('keeps the same riser going when the room is sent again', () =>
    expect(turnSound(onTable(blue2, 1200), onTable(blue2, 900))).toEqual([]));
  it('starts a new riser when another identical card lands', () =>
    expect(turnSound(onTable(blue2, 400), onTable(twin, 1500))).toContainEqual({ sfx: 'jumpIn', delayMs: 0, durationMs: 1500 }));
  it('stays quiet when you cannot jump in', () => expect(turnSound(onTable(opening, null), onTable(blue2, null))).toEqual([]));
});

const drawTwo: Card = { id: 10, kind: 'draw2', color: 'red', value: null };
it('waits for the drawn cards before it ticks', () =>
  expect(
    turnSound(before(1), {
      you: 0,
      phase: 'playing',
      game: { turn: 3, top: drawTwo, lastAction: { seat: 1, move: 'play', card: drawTwo }, counts: [5, 5, 7, 5], winner: null } as GameView,
    } as RoomView),
  ).toEqual([{ sfx: 'tick', delayMs: timeline({ type: 'play', kind: 'draw2', draws: 2, reveal: false }).endsAt }]));

const shouted = (lastAction: LastAction): RoomView => view(1, 'playing', lastAction);
const quiet = shouted({ seat: 1, move: 'draw' });

it('sounds the alarm when someone else calls last card', () =>
  expect(turnSound(quiet, shouted({ seat: 2, move: 'callLast' }))).toEqual([{ sfx: 'lastCard', delayMs: 0 }]));
it('stays quiet when you call last card', () => expect(turnSound(quiet, shouted({ seat: 0, move: 'callLast' }))).toEqual([]));
it('blows the whistle for any catch', () =>
  expect(turnSound(quiet, shouted({ seat: 0, move: 'catch', target: 1 }))).toEqual([{ sfx: 'whistle', delayMs: 0 }]));

const challenged = (bluff: boolean, counts: number[]): RoomView =>
  ({
    you: 0,
    phase: 'playing',
    game: {
      turn: 2,
      top: opening,
      counts,
      winner: null,
      lastAction: { seat: 1, move: 'challenge', target: 0, bluff, count: 4 },
    } as GameView,
  }) as RoomView;

describe('challenge', () => {
  const times = timeline({ type: 'challenge', count: 4 });

  it('rings the bell, then sparkles when the bluff is caught', () =>
    expect(turnSound(view(1), challenged(true, [9, 5, 5, 5]))).toEqual([
      { sfx: 'challenge', delayMs: 0 },
      { sfx: 'challengeWon', delayMs: times.resultAt },
      { sfx: 'tick', delayMs: times.endsAt },
    ]));

  it('plays the sad trombone when there was no bluff', () =>
    expect(turnSound(view(1), challenged(false, [5, 9, 5, 5]))).toContainEqual({ sfx: 'challengeLost', delayMs: times.resultAt }));
});

const ended = (winner: number, phase: Phase = 'finished'): RoomView =>
  ({ you: 0, phase, game: { turn: 1, winner, top: opening, counts: [5, 5, 5, 5], lastAction: passed } as GameView }) as RoomView;

it('cheers when you win the round', () => expect(turnSound(view(0), ended(0))).toEqual([{ sfx: 'victory', delayMs: RESULT_DELAY_MS }]));
it('commiserates when someone else wins', () =>
  expect(turnSound(view(0), ended(2))).toEqual([{ sfx: 'defeat', delayMs: RESULT_DELAY_MS }]));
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

it('holds the trap cards back until the trap has snapped', () => {
  const plain = timeline({ type: 'draw', count: 1 });
  const trapped = timeline({ type: 'draw', count: 3, trap: 2 });
  expect(trapped.trapAt).toBe(plain.endsAt);
  expect(trapped.trapDrawsAt).toBe(plain.endsAt + TRAP_SHOUT_MS);
  expect(trapped.endsAt).toBeGreaterThan(trapped.trapDrawsAt!);
});

it('times a sprung trap when the deck had only one card left', () => expect(timeline({ type: 'draw', trap: 2 }).endsAt).toBeGreaterThan(0));

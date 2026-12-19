import { BOT_NAMES } from './botNames';
import { Room, type RoomOptions } from './room';

let opts: RoomOptions;
beforeEach(() => {
  opts = { turnMs: 15000, botDelayMs: [1000, 1800], onUpdate: vi.fn(), onNotice: vi.fn() };
});

it('makes the first joiner host', () => {
  const room = new Room('ABCD', opts);
  expect(room.join('p1', 'Ana')).toEqual({ ok: true });
  expect(room.addBot('p1')).toEqual({ ok: true });
  expect(room.addBot('p2').ok).toBe(false);
  const v = room.viewFor('p1');
  expect(v.hostSeat).toBe(0);
  expect(v.you).toBe(0);
  expect(v.code).toBe('ABCD');
  expect(v.phase).toBe('lobby');
  expect(v.seats.map(s => s.bot)).toEqual([false, true]);
});

it('gives bots different names from the list, never a player name', () => {
  const room = new Room('ABCD', { ...opts, rng: () => 0 });
  room.join('p1', BOT_NAMES[1]);
  for (let i = 0; i < 7; i++) room.addBot('p1');
  const botNames = room.seats.filter(s => s.bot).map(s => s.name);
  expect(new Set(botNames).size).toBe(7);
  expect(botNames.every(name => BOT_NAMES.includes(name))).toBe(true);
  expect(botNames).not.toContain(BOT_NAMES[1]);
});

it('caps the room at 8 seats', () => {
  const room = new Room('ABCD', opts);
  room.join('p1', 'Ana');
  for (let i = 0; i < 7; i++) expect(room.addBot('p1').ok).toBe(true);
  expect(room.addBot('p1').ok).toBe(false);
  expect(room.join('p2', 'Bea').ok).toBe(false);
});

it('lets only the host start, filling empty seats up to 4 with bots', () => {
  const room = new Room('ABCD', opts);
  room.join('p1', 'Ana');
  room.join('p2', 'Bea');
  expect(room.start('p2').ok).toBe(false);
  expect(room.start('p1')).toEqual({ ok: true });
  expect(room.phase).toBe('playing');
  expect(room.seats.map(s => s.bot)).toEqual([false, false, true, true]);
  expect(room.game!.hands).toHaveLength(4);
  room.dispose();
});

it('never seats more than 8 players, whatever the host asks for', () => {
  const room = new Room('ABCD', opts);
  room.join('p1', 'Ana');
  room.start('p1', 20);
  expect(room.seats).toHaveLength(8);
  room.dispose();
});

it('refuses new players mid-game but lets a known player reconnect', () => {
  const room = new Room('ABCD', opts);
  room.join('p1', 'Ana');
  room.join('p2', 'Bea');
  room.addBot('p1');
  room.addBot('p1');
  room.start('p1');
  expect(room.join('p9', 'Zed').ok).toBe(false);
  room.disconnect('p2');
  expect(room.seats[1].connected).toBe(false);
  expect(room.join('p2', 'Bea')).toEqual({ ok: true });
  expect(room.seats[1].connected).toBe(true);
  room.dispose();
});

it('frees a lobby seat on disconnect and hands host over', () => {
  const room = new Room('ABCD', opts);
  room.join('p1', 'Ana');
  room.join('p2', 'Bea');
  room.disconnect('p1');
  const v = room.viewFor('p2');
  expect(v.seats.map(s => s.name)).toEqual(['Bea']);
  expect(v.hostSeat).toBe(0);
  expect(v.you).toBe(0);
});

it('solo rooms refuse strangers', () => {
  const room = new Room('WXYZ', { ...opts, solo: true });
  expect(room.join('p1', 'Ana').ok).toBe(true);
  expect(room.join('p2', 'Bea').ok).toBe(false);
});

it('shows a player only their own hand', () => {
  const room = new Room('ABCD', opts);
  room.join('p1', 'Ana');
  for (let i = 0; i < 3; i++) room.addBot('p1');
  room.start('p1');
  const v = room.viewFor('p1');
  expect(v.game!.hand).toEqual(room.game!.hands[0]);
  expect(JSON.stringify(v)).not.toContain('"hands"');
  room.dispose();
});

const fullLobby = () => {
  const room = new Room('ABCD', { ...opts, countdownMs: 4000 });
  room.join('p1', 'Ana');
  room.join('p2', 'Bea');
  room.addBot('p1');
  room.addBot('p1');
  return room;
};

describe('start countdown', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('waits before the game begins and tells everyone how long is left', () => {
    const room = fullLobby();
    expect(room.start('p1')).toEqual({ ok: true });
    expect(room.viewFor('p2')).toMatchObject({ phase: 'lobby', startMsLeft: 4000 });
    vi.advanceTimersByTime(3999);
    expect(room.viewFor('p2').phase).toBe('lobby');
    expect(room.viewFor('p2').startMsLeft).toBe(1);
    vi.advanceTimersByTime(1);
    expect(room.viewFor('p2')).toMatchObject({ phase: 'playing', startMsLeft: null });
    room.dispose();
  });

  it('lets the host cancel and nobody else', () => {
    const room = fullLobby();
    expect(room.cancelStart('p1').ok).toBe(false);
    room.start('p1');
    expect(room.cancelStart('p2').ok).toBe(false);
    expect(room.cancelStart('p1')).toEqual({ ok: true });
    expect(room.viewFor('p1').startMsLeft).toBeNull();
    vi.advanceTimersByTime(5000);
    expect(room.viewFor('p1').phase).toBe('lobby');
  });

  it('does not count down twice', () => {
    const room = fullLobby();
    room.start('p1');
    expect(room.start('p1').ok).toBe(false);
    room.dispose();
  });

  it('adds the bots when the countdown ends, giving free seats to people first', () => {
    const room = new Room('ABCD', { ...opts, countdownMs: 4000 });
    for (const [id, name] of [
      ['p1', 'Ana'],
      ['p2', 'Bea'],
      ['p3', 'Cid'],
      ['p4', 'Dia'],
    ])
      room.join(id, name);
    room.start('p1', 4);
    expect(room.seats).toHaveLength(4);
    room.join('p5', 'Eli');
    vi.advanceTimersByTime(4000);
    expect(room.seats.map(s => s.bot)).toEqual([false, false, false, false, false, true, true, true]);
    room.dispose();
  });

  it('cancels when a player leaves', () => {
    const room = fullLobby();
    room.start('p1');
    room.disconnect('p2');
    expect(room.viewFor('p1').startMsLeft).toBeNull();
    expect(opts.onNotice).toHaveBeenCalledWith('The start was cancelled because a player left');
    vi.advanceTimersByTime(5000);
    expect(room.viewFor('p1').phase).toBe('lobby');
  });

  it('starts at once for a solo game', () => {
    const room = new Room('ABCD', { ...opts, countdownMs: 4000, solo: true });
    room.join('p1', 'Ana');
    for (let i = 0; i < 3; i++) room.addBot('p1');
    room.start('p1');
    expect(room.viewFor('p1').phase).toBe('playing');
  });
});

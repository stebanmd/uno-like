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

it('removes bots only', () => {
  const room = new Room('ABCD', opts);
  room.join('p1', 'Ana');
  room.join('p2', 'Bea');
  room.addBot('p1');
  expect(room.removeBot('p1', 'Bea').ok).toBe(false);
  expect(room.removeBot('p1', room.seats[2].name)).toEqual({ ok: true });
  expect(room.seats.map(s => s.name)).toEqual(['Ana', 'Bea']);
});

it('removes the bot the host picked even after someone leaves', () => {
  const room = new Room('ABCD', opts);
  room.join('p1', 'Ana');
  room.join('p2', 'Bea');
  room.addBot('p1');
  room.addBot('p1');
  const [first, second] = [room.seats[2].name, room.seats[3].name];
  room.disconnect('p2');
  expect(room.removeBot('p1', first)).toEqual({ ok: true });
  expect(room.seats.map(s => s.name)).toEqual(['Ana', second]);
});

it('needs 4 to 6 seats to start', () => {
  const room = new Room('ABCD', opts);
  room.join('p1', 'Ana');
  room.addBot('p1');
  room.addBot('p1');
  expect(room.start('p1').ok).toBe(false);
  room.addBot('p1');
  expect(room.start('p2').ok).toBe(false);
  expect(room.start('p1')).toEqual({ ok: true });
  expect(room.phase).toBe('playing');
  expect(room.game!.hands).toHaveLength(4);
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

import type { AddressInfo } from 'node:net';
import type { Ack, ClientToServerEvents, RoomView, ServerToClientEvents } from '@lastcard/shared';
import { io as connect, type Socket } from 'socket.io-client';
import { createAppServer } from './server';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

let app: ReturnType<typeof createAppServer>;
let url: string;
let clients: Client[];

beforeEach(async () => {
  app = createAppServer({ turnMs: 50, botDelayMs: [0, 0], roomIdleMs: 100 });
  await new Promise<void>(resolve => app.httpServer.listen(0, resolve));
  url = `http://localhost:${(app.httpServer.address() as AddressInfo).port}`;
  clients = [];
});

afterEach(async () => {
  clients.forEach(c => c.disconnect());
  for (const room of app.rooms.values()) room.dispose();
  await app.io.close();
});

function client(): Client {
  const c: Client = connect(url, { transports: ['websocket'], forceNew: true });
  clients.push(c);
  return c;
}

function nextRoom(c: Client, matches: (v: RoomView) => boolean, timeoutMs = 2000): Promise<RoomView> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('no matching room event')), timeoutMs);
    const listener = (v: RoomView) => {
      if (!matches(v)) return;
      clearTimeout(timer);
      c.off('room', listener);
      resolve(v);
    };
    c.on('room', listener);
  });
}

function nextError(c: Client): Promise<string> {
  return new Promise(resolve => c.once('error', resolve));
}

function create(c: Client, playerId: string, name: string): Promise<Ack> {
  return new Promise(resolve => c.emit('createRoom', { playerId, name }, resolve));
}

function join(c: Client, playerId: string, name: string, code: string): Promise<Ack> {
  return new Promise(resolve => c.emit('joinRoom', { playerId, name, code }, resolve));
}

async function createAndGetCode(c: Client, playerId: string, name: string): Promise<string> {
  const first = nextRoom(c, () => true);
  expect(await create(c, playerId, name)).toEqual({ ok: true });
  return (await first).code;
}

it('plays a room to the end with timed-out humans and bots', async () => {
  const c = client();
  const notices: string[] = [];
  c.on('notice', text => notices.push(text));
  const finished = nextRoom(c, v => v.phase === 'finished', 10000);
  await create(c, 'p1', 'Ana');
  c.emit('addBot');
  c.emit('addBot');
  c.emit('addBot');
  c.emit('start');
  const v = await finished;
  expect(v.game!.winner).not.toBeNull();
  expect(notices.some(n => /is now played by a bot$/.test(n))).toBe(true);
});

it('joins by a code typed in lower case with spaces', async () => {
  const host = client();
  const code = await createAndGetCode(host, 'p1', 'Ana');
  const bothSeated = nextRoom(host, v => v.seats.length === 2);
  expect(await join(client(), 'p2', 'Bea', ` ${code.toLowerCase()} `)).toEqual({ ok: true });
  expect((await bothSeated).seats.map(s => s.name)).toEqual(['Ana', 'Bea']);
});

it('keeps the seat when the old socket disconnects after a rejoin', async () => {
  const oldSocket = client();
  const code = await createAndGetCode(oldSocket, 'p1', 'Ana');
  expect(await join(client(), 'p1', 'Ana', code)).toEqual({ ok: true });
  oldSocket.disconnect();
  await new Promise(r => setTimeout(r, 150));
  expect(app.rooms.get(code)!.seats).toMatchObject([{ playerId: 'p1', connected: true }]);
});

it('rejects malformed payloads without crashing', async () => {
  const c = client();
  expect((await join(c, 'p1', 'Ana', 1 as never)).ok).toBe(false);
  const noAck = nextError(c);
  c.emit('createRoom', null as never, undefined as never);
  expect(await noAck).toBeTruthy();
  await create(c, 'p1', 'Ana');
  const badMove = nextError(c);
  c.emit('move', { type: 'play', cardId: 'x' } as never);
  expect(await badMove).toBeTruthy();
  expect(await create(client(), 'p2', 'Bea')).toEqual({ ok: true });
});

it('deletes a room once nobody is connected', async () => {
  const c = client();
  await createAndGetCode(c, 'p1', 'Ana');
  c.disconnect();
  await new Promise(r => setTimeout(r, 300));
  expect(app.rooms.size).toBe(0);
});

it('starts a solo game with three bots', async () => {
  const c = client();
  const playing = nextRoom(c, v => v.phase === 'playing');
  const ack = await new Promise<Ack>(resolve => c.emit('playSolo', { playerId: 'p1', name: 'Ana' }, resolve));
  expect(ack).toEqual({ ok: true });
  const v = await playing;
  expect(v.seats.map(s => s.bot)).toEqual([false, true, true, true]);
  expect(v.game!.hand).toHaveLength(7);
});

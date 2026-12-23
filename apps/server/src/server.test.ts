import { mkdtempSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join as joinPath } from 'node:path';
import type { Ack, ClientToServerEvents, RoomView, ServerToClientEvents } from '@lastcard/shared';
import { io as connect, type Socket } from 'socket.io-client';
import { createAppServer, withLinkPreview, type AppServerOptions } from './server';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

let app: ReturnType<typeof createAppServer>;
let url: string;
let clients: Client[];

async function serve(extra: Partial<AppServerOptions> = {}): Promise<void> {
  app = createAppServer({ turnMs: 50, botDelayMs: [0, 0], roomIdleMs: 100, waitForAnimations: false, ...extra });
  await new Promise<void>(resolve => app.httpServer.listen(0, resolve));
  url = `http://localhost:${(app.httpServer.address() as AddressInfo).port}`;
}

async function stop(): Promise<void> {
  clients.forEach(c => c.disconnect());
  for (const room of app.rooms.values()) room.dispose();
  await app.io.close();
}

beforeEach(async () => {
  clients = [];
  await serve();
});

afterEach(stop);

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
  c.emit('start', 3);
  const v = await finished;
  expect(v.game!.winner).not.toBeNull();
  expect(notices.some(n => n.endsWith('is now played by a bot'))).toBe(true);
});

it('fills the table with bots when the requested count is not a number', async () => {
  const c = client();
  await create(c, 'p1', 'Ana');
  const playing = nextRoom(c, v => v.phase === 'playing');
  c.emit('start', 'lots' as unknown as number);
  expect((await playing).seats.map(s => s.bot)).toEqual([false, true, true, true]);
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

it('ends the match as soon as the only human presses Leave', async () => {
  await restartWith({ roomIdleMs: 60_000 });
  const c = client();
  await solo(c, 'p1', 'Ana');
  c.disconnect();
  await vi.waitFor(() => expect(app.rooms.size).toBe(0));
});

it('keeps the match while another human has not pressed Leave', async () => {
  await restartWith({ roomIdleMs: 60_000 });
  const ana = client();
  const bea = client();
  const code = await createAndGetCode(ana, 'p1', 'Ana');
  await join(bea, 'p2', 'Bea', code);
  ana.emit('start', 2);
  await vi.waitFor(() => expect(app.rooms.get(code)!.phase).toBe('playing'));
  bea.io.engine.close();
  await vi.waitFor(() => expect(app.rooms.get(code)!.connectedHumans()).toBe(1));
  ana.disconnect();
  await vi.waitFor(() => expect(app.rooms.get(code)!.connectedHumans()).toBe(0));
  expect(app.rooms.size).toBe(1);
});

it('releases the old seat when one connection rejoins under another player id', async () => {
  const c = client();
  const code = await createAndGetCode(c, 'p1', 'Ana');
  await join(c, 'p2', 'Bea', code);
  expect(app.rooms.get(code)!.connectedHumans()).toBe(1);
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

async function seatsFor(opponents: unknown) {
  const c = client();
  const playing = nextRoom(c, v => v.phase === 'playing');
  c.emit('playSolo', { playerId: 'p1', name: 'Ana', opponents: opponents as number }, () => {});
  return (await playing).seats.length;
}

it('starts a solo game with the number of opponents chosen, within 3 to 7', async () => {
  expect(await seatsFor(7)).toBe(8);
  expect(await seatsFor(5)).toBe(6);
  expect(await seatsFor(8)).toBe(4);
  expect(await seatsFor(2)).toBe(4);
  expect(await seatsFor('6')).toBe(4);
});

it('opens rooms with the house rules the player chose', async () => {
  const c = client();
  const playing = nextRoom(c, v => v.phase === 'playing');
  c.emit(
    'playSolo',
    {
      playerId: 'p1',
      name: 'Ana',
      rules: { stacking: true, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
    },
    () => {},
  );
  expect((await playing).rules).toEqual({
    stacking: true,
    drawUntilMatch: false,
    jumpIn: false,
    challenge: false,
    swapTwist: false,
    chaoticCards: false,
  });
  const lobby = nextRoom(c, v => v.phase === 'lobby');
  c.emit(
    'createRoom',
    {
      playerId: 'p1',
      name: 'Ana',
      rules: { stacking: false, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
    },
    () => {},
  );
  expect((await lobby).rules).toEqual({
    stacking: false,
    drawUntilMatch: false,
    jumpIn: false,
    challenge: false,
    swapTwist: false,
    chaoticCards: false,
  });
});

function solo(c: Client, playerId: string, name: string): Promise<Ack> {
  return new Promise(resolve => c.emit('playSolo', { playerId, name }, resolve));
}

async function restartWith(extra: Partial<AppServerOptions>): Promise<void> {
  await stop();
  await serve(extra);
}

it('refuses new rooms once the server is full', async () => {
  await restartWith({ maxRooms: 2 });
  expect(await create(client(), 'p1', 'Ana')).toEqual({ ok: true });
  expect(await create(client(), 'p2', 'Bea')).toEqual({ ok: true });
  expect(await create(client(), 'p3', 'Cid')).toEqual({ ok: false, error: 'The server is full, try again later' });
});

it('closes the empty room you leave behind when you open another', async () => {
  const c = client();
  await create(c, 'p1', 'Ana');
  await create(c, 'p1', 'Ana');
  await solo(c, 'p1', 'Ana');
  expect(app.rooms.size).toBe(1);
});

it('limits how often one address can open or join rooms', async () => {
  await restartWith({ roomRequestsPerMinute: 3 });
  const c = client();
  for (let i = 0; i < 3; i++) expect(await create(c, 'p1', 'Ana')).toEqual({ ok: true });
  expect(await join(client(), 'p2', 'Bea', 'ABCD')).toEqual({ ok: false, error: 'Too many attempts, wait a minute' });
});

it('keeps your seat when joining another room fails', async () => {
  const ana = client();
  const code = await createAndGetCode(ana, 'p1', 'Ana');
  const bea = client();
  const started = await createAndGetCode(bea, 'p2', 'Bea');
  const playing = nextRoom(bea, v => v.phase === 'playing');
  bea.emit('start', 3);
  await playing;
  expect((await join(ana, 'p1', 'Ana', started)).ok).toBe(false);
  expect(app.rooms.get(code)!.seats[0].connected).toBe(true);
});

it('treats a solo game as if its code did not exist', async () => {
  const owner = client();
  const playing = nextRoom(owner, v => v.phase === 'playing');
  await solo(owner, 'p1', 'Ana');
  const { code } = await playing;
  expect(await join(client(), 'p2', 'Bea', code)).toEqual({ ok: false, error: 'No room with that code' });
});

it('refuses sockets opened by other websites', async () => {
  const stranger: Client = connect(url, { transports: ['websocket'], forceNew: true, extraHeaders: { Origin: 'http://evil.example' } });
  clients.push(stranger);
  await expect(
    new Promise((resolve, reject) => {
      stranger.on('connect', () => resolve(true));
      stranger.on('connect_error', reject);
    }),
  ).rejects.toThrow('websocket error');
});

it('refuses oversized messages', async () => {
  const c = client();
  const dropped = new Promise(resolve => c.on('disconnect', resolve));
  c.emit('createRoom', { playerId: 'p1', name: 'a'.repeat(100_000) }, () => {});
  expect(await dropped).toBeTruthy();
});

it('serves the app page only to page requests and does not name its framework', async () => {
  const staticDir = mkdtempSync(joinPath(tmpdir(), 'lastcard-'));
  writeFileSync(joinPath(staticDir, 'index.html'), '<!doctype html>');
  await restartWith({ staticDir });
  const page = await fetch(`${url}/room/ABCD`, { headers: { Accept: 'text/html' } });
  expect(page.status).toBe(200);
  expect(page.headers.get('x-powered-by')).toBeNull();
  expect(page.headers.get('x-content-type-options')).toBe('nosniff');
  expect((await fetch(`${url}/assets/missing.js`, { headers: { Accept: '*/*' } })).status).toBe(404);
  expect((await fetch(`${url}/`, { method: 'POST' })).status).toBe(404);
});

it('gives a shared room link a preview naming the room, with full image and page addresses', async () => {
  const staticDir = mkdtempSync(joinPath(tmpdir(), 'lastcard-'));
  const head =
    '<meta property="og:title" content="Last Card" /><meta property="og:url" content="/" /><meta property="og:image" content="/og-image.png" />';
  writeFileSync(joinPath(staticDir, 'index.html'), head);
  await restartWith({ staticDir });
  const page = await (await fetch(`${url}/?join=fptk`, { headers: { Accept: 'text/html' } })).text();
  expect(page).toContain('content="Join my Last Card room FPTK"');
  expect(page).toContain(`content="${url}/?join=FPTK"`);
  expect(page).toContain(`content="${url}/og-image.png"`);
  expect(await (await fetch(`${url}/`, { headers: { Accept: 'text/html' } })).text()).toContain('content="Last Card"');
});

const pageWithHost = (host: string) =>
  new Promise<string>((resolve, reject) => {
    const get = request(`${url}/?join=ABCD`, { headers: { Host: host, Accept: 'text/html' } }, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => (body += chunk));
      res.on('end', () => resolve(body));
    });
    get.on('error', reject).end();
  });

it('ignores a Host header that is not a plain host name', async () => {
  const staticDir = mkdtempSync(joinPath(tmpdir(), 'lastcard-'));
  writeFileSync(
    joinPath(staticDir, 'index.html'),
    '<meta property="og:url" content="/" /><meta property="og:image" content="/og-image.png" />',
  );
  await restartWith({ staticDir });
  for (const host of ['evil.example"><script>alert(1)</script>', 'evil.example/$&', 'evil example']) {
    const page = await pageWithHost(host);
    expect(page).not.toContain('evil');
    expect(page).toContain('<meta property="og:image" content="/og-image.png" />');
  }
});

it('keeps relative preview addresses when the host is unknown', () => {
  const head = '<meta property="og:title" content="Last Card" /><meta property="og:image" content="/og-image.png" />';
  expect(withLinkPreview(head, null, 'ABCD')).toBe(
    '<meta property="og:title" content="Join my Last Card room ABCD" /><meta property="og:image" content="/og-image.png" />',
  );
});

it('never rate-limits a player reconnecting to their seat in a running game', async () => {
  await restartWith({ roomRequestsPerMinute: 3 });
  const ana = client();
  const code = await createAndGetCode(ana, 'p1', 'Ana');
  const bea = client();
  expect(await join(bea, 'p2', 'Bea', code)).toEqual({ ok: true });
  expect((await join(client(), 'p3', 'Cid', 'ZZZZ')).ok).toBe(false);
  const playing = nextRoom(ana, v => v.phase === 'playing');
  ana.emit('start', 2);
  await playing;
  bea.disconnect();
  expect(await join(client(), 'p2', 'Bea', code)).toEqual({ ok: true });
});

it('keeps a room while someone in it is only briefly offline', async () => {
  const ana = client();
  const code = await createAndGetCode(ana, 'p1', 'Ana');
  const bea = client();
  await join(bea, 'p2', 'Bea', code);
  const playing = nextRoom(ana, v => v.phase === 'playing');
  ana.emit('start', 2);
  await playing;
  bea.io.engine.close();
  await create(ana, 'p1', 'Ana');
  expect(app.rooms.has(code)).toBe(true);
});

it('refuses to be framed, except for the tutorial examples by the app itself', async () => {
  expect((await fetch(`${url}/`)).headers.get('x-frame-options')).toBe('DENY');
  expect((await fetch(`${url}/?example=draw`)).headers.get('x-frame-options')).toBe('SAMEORIGIN');
});

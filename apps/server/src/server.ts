import { randomInt } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server as HttpServer } from 'node:http';
import { extname, join } from 'node:path';
import {
  MAX_OPPONENTS,
  MIN_OPPONENTS,
  parseRules,
  type Ack,
  type ClientToServerEvents,
  type Hello,
  type Rules,
  type ServerToClientEvents,
} from '@lastcard/shared';
import express from 'express';
import { Server, type Socket } from 'socket.io';
import { roundLog } from './playLog';
import { Room } from './room';
import { isMove, parseCode, parseHello } from './validate';

interface SocketData {
  playerId?: string;
  code?: string;
}
type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

export interface AppServerOptions {
  turnMs: number;
  botDelayMs: [number, number];
  roomIdleMs?: number;
  staticDir?: string;
  maxRooms?: number;
  roomRequestsPerMinute?: number;
  logDir?: string;
  waitForAnimations?: boolean;
  countdownMs?: number;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const fail = (error: string): Ack => ({ ok: false, error });
const CODE_ATTEMPTS = 100;
const MAX_MESSAGE_BYTES = 16_384;
const MINUTE_MS = 60_000;

function sameSite(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

const botsIn = (given: unknown): number =>
  Number.isInteger(given) && (given as number) >= 0 && (given as number) <= MAX_OPPONENTS ? (given as number) : 0;
const opponentsIn = (payload: unknown): number => {
  const given = (payload as { opponents?: unknown } | null)?.opponents;
  return Number.isInteger(given) && (given as number) >= MIN_OPPONENTS && (given as number) <= MAX_OPPONENTS
    ? (given as number)
    : MIN_OPPONENTS;
};

const SAFE_HOST = /^[A-Za-z0-9.-]+(:\d{1,5})?$|^\[[0-9A-Fa-f:]+\](:\d{1,5})?$/;

export function withLinkPreview(html: string, origin: string | null, code: string | null): string {
  const path = code ? `/?join=${code}` : '/';
  let page = html;
  if (origin) {
    page = page
      .replace(/(<meta property="og:image" content=")[^"]*/, `$1${origin}/og-image.png`)
      .replace(/(<meta property="og:url" content=")[^"]*/, `$1${origin}${path}`);
  }
  if (code) page = page.replace(/(<meta property="og:title" content=")[^"]*/, `$1Join my Last Card room ${code}`);
  return page;
}

const rulesIn = (payload: unknown): Rules => parseRules((payload as { rules?: unknown } | null)?.rules);

export function createAppServer(opts: AppServerOptions): {
  httpServer: HttpServer;
  io: Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
  rooms: Map<string, Room>;
} {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    const frameable = typeof req.query.example === 'string';
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': frameable ? 'SAMEORIGIN' : 'DENY',
      'Referrer-Policy': 'no-referrer',
    });
    next();
  });
  if (opts.staticDir) {
    const staticDir = opts.staticDir;
    app.use(express.static(staticDir, { index: false }));
    app.get('/{*page}', (req, res, next) => {
      if (extname(req.path) || !req.accepts('html')) return next();
      const host = req.get('host') ?? '';
      const origin = SAFE_HOST.test(host) ? `${req.protocol}://${host}` : null;
      readFile(join(staticDir, 'index.html'), 'utf8').then(
        html => res.type('html').send(withLinkPreview(html, origin, parseCode(req.query.join))),
        () => res.status(404).end(),
      );
    });
  }
  const httpServer = createServer(app);
  const io = new Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>(httpServer, {
    maxHttpBufferSize: MAX_MESSAGE_BYTES,
    allowRequest: (req, callback) => callback(null, sameSite(req)),
  });
  const rooms = new Map<string, Room>();
  const idleTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const roomIdleMs = opts.roomIdleMs ?? 5 * MINUTE_MS;
  const maxRooms = opts.maxRooms ?? 200;
  const roomRequestsPerMinute = opts.roomRequestsPerMinute ?? 20;
  const roomRequests = new Map<string, number[]>();

  function allowRoomRequest(address: string): boolean {
    const now = Date.now();
    const recent = (roomRequests.get(address) ?? []).filter(at => now - at < MINUTE_MS);
    const allowed = recent.length < roomRequestsPerMinute;
    if (allowed) recent.push(now);
    roomRequests.set(address, recent);
    return allowed;
  }

  const socketsIn = (code: string): AppSocket[] =>
    [...(io.sockets.adapter.rooms.get(code) ?? [])].flatMap(id => io.sockets.sockets.get(id) ?? []);

  function broadcast(code: string): void {
    const room = rooms.get(code);
    if (!room) return;
    for (const s of socketsIn(code)) if (s.data.playerId) s.emit('room', room.viewFor(s.data.playerId));
  }

  function newCode(): string | null {
    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
      const code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
      if (!rooms.has(code)) return code;
    }
    return null;
  }

  function openRoom(solo: boolean, rules: Rules): Room | null {
    const code = rooms.size < maxRooms ? newCode() : null;
    if (!code) return null;
    const room = new Room(code, {
      turnMs: opts.turnMs,
      botDelayMs: opts.botDelayMs,
      solo,
      rules,
      onUpdate: () => broadcast(code),
      onNotice: text => io.to(code).emit('notice', text),
      log: opts.logDir ? roundLog(opts.logDir, code) : undefined,
      waitForAnimations: opts.waitForAnimations,
      countdownMs: opts.countdownMs,
    });
    rooms.set(code, room);
    return room;
  }

  function closeIfEmpty(code: string): void {
    if (idleTimers.has(code)) return;
    idleTimers.set(
      code,
      setTimeout(() => {
        idleTimers.delete(code);
        if (rooms.get(code)?.connectedHumans() === 0) close(code);
      }, roomIdleMs),
    );
  }

  function close(code: string): void {
    clearTimeout(idleTimers.get(code));
    idleTimers.delete(code);
    rooms.get(code)?.dispose();
    rooms.delete(code);
  }

  function leave(socket: AppSocket, quit: boolean): void {
    const { code, playerId } = socket.data;
    if (!code || !playerId) return;
    socket.leave(code);
    socket.data.code = undefined;
    const room = rooms.get(code);
    if (!room) return;
    if (!socketsIn(code).some(s => s.data.playerId === playerId)) room.disconnect(playerId, quit);
    if (room.connectedHumans() > 0) return;
    if (quit && room.everyHumanQuit()) close(code);
    else closeIfEmpty(code);
  }

  function enter(socket: AppSocket, room: Room, hello: Hello): Ack {
    const result = room.join(hello.playerId, hello.name);
    if (!result.ok) {
      if (room.connectedHumans() === 0) closeIfEmpty(room.code);
      return result;
    }
    if (socket.data.code !== room.code || socket.data.playerId !== hello.playerId) leave(socket, true);
    socket.data.playerId = hello.playerId;
    socket.data.code = room.code;
    socket.join(room.code);
    clearTimeout(idleTimers.get(room.code));
    idleTimers.delete(room.code);
    broadcast(room.code);
    return result;
  }

  io.on('connection', socket => {
    const reply = (ack: unknown, result: Ack) => {
      if (typeof ack === 'function') ack(result);
      else if (!result.ok) socket.emit('error', result.error);
    };
    const inRoom = (act: (room: Room, playerId: string) => Ack) => {
      const room = rooms.get(socket.data.code ?? '');
      const playerId = socket.data.playerId;
      const result = room && playerId ? act(room, playerId) : fail('You are not in a room');
      if (!result.ok) socket.emit('error', result.error);
    };

    const roomRequest = (payload: unknown, ack: unknown, returning: (hello: Hello) => boolean = () => false): Hello | null => {
      const hello = parseHello(payload);
      if (!hello) reply(ack, fail('Please enter a name'));
      else if (!returning(hello) && !allowRoomRequest(socket.handshake.address)) reply(ack, fail('Too many attempts, wait a minute'));
      else return hello;
      return null;
    };
    const serverFull = fail('The server is full, try again later');

    socket.on('playSolo', (payload, ack) => {
      const hello = roomRequest(payload, ack);
      if (!hello) return;
      const room = openRoom(true, rulesIn(payload));
      if (!room) return reply(ack, serverFull);
      const result = enter(socket, room, hello);
      room.start(hello.playerId, opponentsIn(payload));
      reply(ack, result);
    });

    socket.on('createRoom', (payload, ack) => {
      const hello = roomRequest(payload, ack);
      if (!hello) return;
      const room = openRoom(false, rulesIn(payload));
      reply(ack, room ? enter(socket, room, hello) : serverFull);
    });

    socket.on('joinRoom', (payload, ack) => {
      const code = parseCode((payload as { code?: unknown } | null)?.code);
      const room = code ? rooms.get(code) : undefined;
      const hello = roomRequest(payload, ack, ({ playerId }) => room?.holdsSeat(playerId) ?? false);
      if (!hello) return;
      reply(ack, room ? enter(socket, room, hello) : fail('No room with that code'));
    });

    socket.on('start', bots => inRoom((room, playerId) => room.start(playerId, botsIn(bots))));
    socket.on('cancelStart', () => inRoom((room, playerId) => room.cancelStart(playerId)));
    socket.on('resume', () => inRoom((room, playerId) => room.resume(playerId)));
    socket.on('move', move => inRoom((room, playerId) => (isMove(move) ? room.move(playerId, move) : fail('Bad move'))));
    socket.on('disconnect', reason => leave(socket, reason === 'client namespace disconnect'));
  });

  return { httpServer, io, rooms };
}

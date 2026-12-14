import { createServer, type Server as HttpServer } from 'node:http';
import { join } from 'node:path';
import type { Ack, ClientToServerEvents, Hello, ServerToClientEvents } from '@lastcard/shared';
import express from 'express';
import { Server, type Socket } from 'socket.io';
import { Room } from './room';
import { isMove, parseCode, parseHello } from './validate';

interface SocketData { playerId?: string; code?: string }
type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

export interface AppServerOptions { turnMs: number; botDelayMs: [number, number]; roomIdleMs?: number; staticDir?: string }

const SOLO_BOTS = 3;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const fail = (error: string): Ack => ({ ok: false, error });

export function createAppServer(opts: AppServerOptions): {
  httpServer: HttpServer;
  io: Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
  rooms: Map<string, Room>;
} {
  const app = express();
  if (opts.staticDir) {
    const staticDir = opts.staticDir;
    app.use(express.static(staticDir));
    app.use((_req, res) => res.sendFile(join(staticDir, 'index.html')));
  }
  const httpServer = createServer(app);
  const io = new Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>(httpServer);
  const rooms = new Map<string, Room>();
  const idleTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const roomIdleMs = opts.roomIdleMs ?? 5 * 60_000;

  const socketsIn = (code: string): AppSocket[] =>
    [...(io.sockets.adapter.rooms.get(code) ?? [])].flatMap(id => io.sockets.sockets.get(id) ?? []);

  function broadcast(code: string): void {
    const room = rooms.get(code);
    if (!room) return;
    for (const s of socketsIn(code)) if (s.data.playerId) s.emit('room', room.viewFor(s.data.playerId));
  }

  function newCode(): string {
    let code: string;
    do code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
    while (rooms.has(code));
    return code;
  }

  function openRoom(solo: boolean): Room {
    const code = newCode();
    const room = new Room(code, {
      turnMs: opts.turnMs,
      botDelayMs: opts.botDelayMs,
      solo,
      onUpdate: () => broadcast(code),
      onNotice: text => io.to(code).emit('notice', text),
    });
    rooms.set(code, room);
    return room;
  }

  function closeIfEmpty(code: string): void {
    if (idleTimers.has(code)) return;
    idleTimers.set(code, setTimeout(() => {
      idleTimers.delete(code);
      const room = rooms.get(code);
      if (room && room.connectedHumans() === 0) {
        room.dispose();
        rooms.delete(code);
      }
    }, roomIdleMs));
  }

  function leave(socket: AppSocket): void {
    const { code, playerId } = socket.data;
    if (!code || !playerId) return;
    socket.leave(code);
    socket.data.code = undefined;
    const room = rooms.get(code);
    if (!room) return;
    if (!socketsIn(code).some(s => s.data.playerId === playerId)) room.disconnect(playerId);
    if (room.connectedHumans() === 0) closeIfEmpty(code);
  }

  function enter(socket: AppSocket, room: Room, hello: Hello): Ack {
    leave(socket);
    const result = room.join(hello.playerId, hello.name);
    if (!result.ok) {
      if (room.connectedHumans() === 0) closeIfEmpty(room.code);
      return result;
    }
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

    socket.on('playSolo', (payload, ack) => {
      const hello = parseHello(payload);
      if (!hello) return reply(ack, fail('Please enter a name'));
      const room = openRoom(true);
      const result = enter(socket, room, hello);
      for (let i = 0; i < SOLO_BOTS; i++) room.addBot(hello.playerId);
      room.start(hello.playerId);
      reply(ack, result);
    });

    socket.on('createRoom', (payload, ack) => {
      const hello = parseHello(payload);
      if (!hello) return reply(ack, fail('Please enter a name'));
      reply(ack, enter(socket, openRoom(false), hello));
    });

    socket.on('joinRoom', (payload, ack) => {
      const hello = parseHello(payload);
      if (!hello) return reply(ack, fail('Please enter a name'));
      const code = parseCode((payload as { code?: unknown } | null)?.code);
      const room = code ? rooms.get(code) : undefined;
      reply(ack, room ? enter(socket, room, hello) : fail('No room with that code'));
    });

    socket.on('addBot', () => inRoom((room, playerId) => room.addBot(playerId)));
    socket.on('removeBot', seat =>
      inRoom((room, playerId) => (Number.isInteger(seat) ? room.removeBot(playerId, seat) : fail('Bad seat'))));
    socket.on('start', () => inRoom((room, playerId) => room.start(playerId)));
    socket.on('move', move => inRoom((room, playerId) => (isMove(move) ? room.move(playerId, move) : fail('Bad move'))));
    socket.on('disconnect', () => leave(socket));
  });

  return { httpServer, io, rooms };
}

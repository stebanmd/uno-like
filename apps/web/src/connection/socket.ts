import type { ClientToServerEvents, ServerToClientEvents } from '@lastcard/shared';
import { io, type Socket } from 'socket.io-client';
import { clearRoomCode } from './identity';

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io({ autoConnect: false });

export function leaveRoom(): void {
  socket.disconnect();
  clearRoomCode();
  location.reload();
}

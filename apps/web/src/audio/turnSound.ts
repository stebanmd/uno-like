import type { RoomView } from '@lastcard/shared';
import { skippedSeat } from '../flight';
import { FLIGHT_MS } from '../FlyingCard';

export type Sfx = 'tick' | 'yourTurn' | 'skip';
export interface Cue { sfx: Sfx; delayMs: number }

export const SKIP_HOLD_MS = 600;

export function turnSound(prev: RoomView | null, next: RoomView): Cue[] {
  if (next.phase !== 'playing' || !next.game) return [];
  const yourTurn = next.game.turn === next.you;
  const roundStarting = !prev?.game || prev.phase !== 'playing';
  if (roundStarting) return yourTurn ? [{ sfx: 'yourTurn', delayMs: 0 }] : [];
  if (skippedSeat(prev.game, next.game) !== null) {
    const skip: Cue = { sfx: 'skip', delayMs: FLIGHT_MS };
    return yourTurn ? [skip, { sfx: 'yourTurn', delayMs: FLIGHT_MS + SKIP_HOLD_MS }] : [skip];
  }
  if (prev.game!.turn === next.game.turn) return [];
  return [{ sfx: yourTurn ? 'yourTurn' : 'tick', delayMs: 0 }];
}

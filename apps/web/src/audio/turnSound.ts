import type { RoomView } from '@lastcard/shared';
import { shoutToShow, skippedSeat } from '../flight';
import { FLIGHT_MS } from '../FlyingCard';

export type Sfx = 'tick' | 'yourTurn' | 'skip' | 'lastCard' | 'whistle' | 'victory' | 'defeat';
export interface Cue { sfx: Sfx; delayMs: number }

export const SKIP_HOLD_MS = 600;

export function turnSound(prev: RoomView | null, next: RoomView): Cue[] {
  const winner = next.game?.winner;
  if (next.phase === 'finished' && prev?.phase === 'playing' && winner != null) {
    return [{ sfx: winner === next.you ? 'victory' : 'defeat', delayMs: 0 }];
  }
  if (next.phase !== 'playing' || !next.game) return [];
  const yourTurn = next.game.turn === next.you;
  const roundStarting = !prev?.game || prev.phase !== 'playing';
  if (roundStarting) return yourTurn ? [{ sfx: 'yourTurn', delayMs: 0 }] : [];
  const shout = shoutToShow(prev.game, next.game);
  if (shout?.mark === '!') return [{ sfx: 'whistle', delayMs: 0 }];
  if (shout) return shout.seat === next.you ? [] : [{ sfx: 'lastCard', delayMs: 0 }];
  if (skippedSeat(prev.game, next.game) !== null) {
    const skip: Cue = { sfx: 'skip', delayMs: FLIGHT_MS };
    return yourTurn ? [skip, { sfx: 'yourTurn', delayMs: FLIGHT_MS + SKIP_HOLD_MS }] : [skip];
  }
  if (prev.game!.turn === next.game.turn) return [];
  return [{ sfx: yourTurn ? 'yourTurn' : 'tick', delayMs: 0 }];
}

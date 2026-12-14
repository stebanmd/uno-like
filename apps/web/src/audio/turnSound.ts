import type { RoomView } from '@lastcard/shared';

export type Sfx = 'tick' | 'yourTurn';

export function turnSound(prev: RoomView | null, next: RoomView): Sfx | null {
  if (next.phase !== 'playing' || !next.game) return null;
  const roundStarting = !prev?.game || prev.phase !== 'playing';
  if (roundStarting) return next.game.turn === next.you ? 'yourTurn' : null;
  if (prev.game!.turn === next.game.turn) return null;
  return next.game.turn === next.you ? 'yourTurn' : 'tick';
}

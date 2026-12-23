import { FUSE_MS, RESULT_DELAY_MS, TRAP_SNAP_MS, timeline, type RoomView } from '@lastcard/shared';
import { momentOf, shoutToShow } from '../table/tableEvents';

export type Sfx =
  | 'tick'
  | 'yourTurn'
  | 'skip'
  | 'reverse'
  | 'lastCard'
  | 'whistle'
  | 'victory'
  | 'defeat'
  | 'cancel'
  | 'cardsFall'
  | 'jumpIn'
  | 'challenge'
  | 'challengeWon'
  | 'challengeLost'
  | 'swap'
  | 'twist'
  | 'tnt'
  | 'trapSet'
  | 'trapSnap'
  | 'paint';
interface Cue {
  sfx: Sfx;
  delayMs: number;
  durationMs?: number;
}

export function turnSound(prev: RoomView | null, next: RoomView): Cue[] {
  const winner = next.game?.winner;
  if (next.phase === 'finished' && prev?.phase === 'playing' && winner != null) {
    return [{ sfx: winner === next.you ? 'victory' : 'defeat', delayMs: RESULT_DELAY_MS }];
  }
  if (next.phase !== 'playing' || !next.game) return [];
  const yourTurn = next.game.turn === next.you;
  const roundStarting = !prev?.game || prev.phase !== 'playing';
  const moment = momentOf(roundStarting ? null : prev.game, next.game, next.you);
  const times = moment ? timeline(moment) : null;
  const settled = times?.endsAt ?? 0;
  if (roundStarting) return yourTurn ? [{ sfx: 'yourTurn', delayMs: settled }] : [];
  const shout = shoutToShow(prev.game, next.game);
  const trapSnap: Cue[] =
    moment && next.game.lastAction?.sprung !== undefined ? [{ sfx: 'trapSnap', delayMs: times!.trapAt! + TRAP_SNAP_MS }] : [];
  if (shout?.mark === '!') return [{ sfx: 'whistle', delayMs: 0 }, ...trapSnap];
  if (shout?.mark === '1') return shout.seat === next.you ? [] : [{ sfx: 'lastCard', delayMs: 0 }];
  const cues: Cue[] = [...trapSnap];
  if (shout?.mark === 'challenge')
    cues.push(
      { sfx: 'challenge', delayMs: 0 },
      { sfx: next.game.lastAction!.bluff ? 'challengeWon' : 'challengeLost', delayMs: times!.resultAt! },
    );
  if (times?.skipAt != null) cues.push({ sfx: 'skip', delayMs: times.skipAt });
  if (times?.spinAt != null) cues.push({ sfx: 'reverse', delayMs: times.spinAt });
  if (times?.blastAt != null) cues.push({ sfx: 'tnt', delayMs: times.blastAt - FUSE_MS });
  if (times?.splashAt != null) cues.push({ sfx: 'paint', delayMs: times.splashAt });
  if (moment?.type === 'play' && moment.kind === 'trap') cues.push({ sfx: 'trapSet', delayMs: times!.endsAt });
  if (times?.handsAt != null) cues.push({ sfx: next.game.top.kind === 'twist' ? 'twist' : 'swap', delayMs: times.handsAt });
  const turnMoved = prev.game!.turn !== next.game.turn;
  if (turnMoved && (yourTurn || times?.skipAt == null)) cues.push({ sfx: yourTurn ? 'yourTurn' : 'tick', delayMs: settled });
  const jumpInOpened = next.jumpInMsLeft != null && (prev.jumpInMsLeft == null || prev.game!.top.id !== next.game.top.id);
  if (jumpInOpened) cues.push({ sfx: 'jumpIn', delayMs: 0, durationMs: next.jumpInMsLeft! });
  return cues;
}

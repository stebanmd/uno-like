import type { Phase, RoomView } from '@lastcard/shared';
import { useEffect, useRef } from 'react';

export interface Stats {
  wins: number;
  losses: number;
}
export type RoundResult = 'win' | 'loss';

const STATS = 'lc.stats';
const count = (value: unknown): number => (Number.isInteger(value) && (value as number) > 0 ? (value as number) : 0);

export function loadStats(): Stats {
  try {
    const saved = JSON.parse(localStorage.getItem(STATS) ?? '{}') as Partial<Stats>;
    return { wins: count(saved.wins), losses: count(saved.losses) };
  } catch {
    return { wins: 0, losses: 0 };
  }
}

export function recordRound(result: RoundResult): void {
  const stats = loadStats();
  if (result === 'win') stats.wins++;
  else stats.losses++;
  localStorage.setItem(STATS, JSON.stringify(stats));
}

export function roundResult(previous: Phase | undefined, room: RoomView | null): RoundResult | null {
  const winner = room?.game?.winner;
  if (previous !== 'playing' || room?.phase !== 'finished' || winner == null) return null;
  return winner === room.you ? 'win' : 'loss';
}

export function useRecordRounds(room: RoomView | null): void {
  const previous = useRef(room?.phase);
  useEffect(() => {
    const result = roundResult(previous.current, room);
    previous.current = room?.phase;
    if (result) recordRound(result);
  }, [room]);
}

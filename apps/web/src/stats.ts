import type { Phase, RoomView, SeatView } from '@lastcard/shared';
import { useEffect, useRef } from 'react';

export interface Stats {
  wins: number;
  losses: number;
}
export type RoundResult = 'win' | 'loss';
export interface Rival {
  name: string;
  bot: boolean;
  played: number;
  wins: number;
}

const RIVALS = 'lc.rivals';
const sameRival = (a: Pick<Rival, 'name' | 'bot'>, b: Pick<Rival, 'name' | 'bot'>) => a.name === b.name && a.bot === b.bot;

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

export function loadRivals(): Rival[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(RIVALS) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((r): r is Rival => typeof r?.name === 'string' && typeof r.bot === 'boolean')
      .map(r => ({ name: r.name, bot: r.bot, played: count(r.played), wins: count(r.wins) }));
  } catch {
    return [];
  }
}

export function recordRivals(seats: SeatView[], you: number, winner: number): void {
  const rivals = loadRivals();
  seats.forEach((seat, i) => {
    if (i === you) return;
    let rival = rivals.find(r => sameRival(r, seat));
    if (!rival) rivals.push((rival = { name: seat.name, bot: seat.bot, played: 0, wins: 0 }));
    rival.played++;
    if (i === winner) rival.wins++;
  });
  localStorage.setItem(RIVALS, JSON.stringify(rivals));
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
    if (!result || !room?.game || room.game.winner == null) return;
    recordRound(result);
    recordRivals(room.seats, room.you, room.game.winner);
  }, [room]);
}

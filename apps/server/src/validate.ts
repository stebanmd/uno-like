import { COLORS, type Color, type Hello, type Move } from '@lastcard/shared';

const MAX_NAME = 20;
const MAX_PLAYER_ID = 64;
const INVISIBLE = /[\p{Cc}\u200E\u200F\u202A-\u202E\u2066-\u2069]/gu;

function asRecord(x: unknown): Record<string, unknown> | null {
  return typeof x === 'object' && x !== null ? (x as Record<string, unknown>) : null;
}

export function parseHello(x: unknown): Hello | null {
  const r = asRecord(x);
  if (!r || typeof r.playerId !== 'string' || typeof r.name !== 'string') return null;
  if (r.playerId.length < 1 || r.playerId.length > MAX_PLAYER_ID) return null;
  const name = [...r.name.replace(INVISIBLE, '').trim()].slice(0, MAX_NAME).join('').trim();
  return name ? { playerId: r.playerId, name } : null;
}

export function parseCode(x: unknown): string | null {
  if (typeof x !== 'string') return null;
  const code = x.trim().toUpperCase();
  return /^[A-Z]{4}$/.test(code) ? code : null;
}

export function isMove(x: unknown): x is Move {
  const r = asRecord(x);
  switch (r?.type) {
    case 'play':
      return (
        Number.isInteger(r.cardId) &&
        (r.chosenColor === undefined || COLORS.includes(r.chosenColor as Color)) &&
        (r.swapWith === undefined || Number.isInteger(r.swapWith))
      );
    case 'jumpIn':
      return Number.isInteger(r.cardId);
    case 'draw':
    case 'pass':
    case 'callLast':
    case 'catch':
    case 'challenge':
      return true;
    default:
      return false;
  }
}

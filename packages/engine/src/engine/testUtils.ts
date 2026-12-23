import type { Card, CardKind, Color } from '@lastcard/shared';
import type { Rng } from './deck';
import type { GameState } from './game';

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let nextId = 1000;

export function card(kind: CardKind, color: Color | null, value?: number): Card {
  return { id: nextId++, kind, color, value: value ?? null };
}

export function makeState(overrides: Partial<GameState>): GameState {
  return {
    hands: [[], [], [], []],
    drawPile: Array.from({ length: 20 }, (_, i) => card('number', i % 2 ? 'red' : 'blue', i % 10)),
    discard: [card('number', 'red', 5)],
    color: 'red',
    turn: 0,
    direction: 1,
    turnCount: 0,
    drawnCardId: null,
    stacking: false,
    drawUntilMatch: false,
    jumpIn: false,
    jumpable: false,
    challenge: false,
    challengeable: null,
    traps: [],
    pendingDraw: 0,
    saidLast: [false, false, false, false],
    catchable: [],
    winner: null,
    lastAction: null,
    ...overrides,
  };
}

export type Color = 'red' | 'yellow' | 'green' | 'blue';
export const COLORS: readonly Color[] = ['red', 'yellow', 'green', 'blue'];
export const MIN_SEATS = 4;
export const MAX_SEATS = 8;
export const MIN_OPPONENTS = MIN_SEATS - 1;
export const MAX_OPPONENTS = MAX_SEATS - 1;
export type CardKind = 'number' | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4';
export interface Card {
  id: number;
  kind: CardKind;
  color: Color | null;
  value: number | null;
}

export type Move =
  | { type: 'play'; cardId: number; chosenColor?: Color }
  | { type: 'draw' }
  | { type: 'pass' }
  | { type: 'callLast' }
  | { type: 'catch' };

export interface LastAction {
  seat: number;
  move: Move['type'];
  card?: Card;
  target?: number;
  count?: number;
}

export interface Rules {
  stacking: boolean;
  drawUntilMatch: boolean;
}
export const DEFAULT_RULES: Rules = { stacking: false, drawUntilMatch: false };

export function parseRules(x: unknown): Rules {
  const given = (x ?? {}) as Record<string, unknown>;
  const pick = (key: keyof Rules) => (typeof given[key] === 'boolean' ? (given[key] as boolean) : DEFAULT_RULES[key]);
  return { stacking: pick('stacking'), drawUntilMatch: pick('drawUntilMatch') };
}

export interface GameView {
  hand: Card[];
  counts: number[];
  top: Card;
  color: Color;
  turn: number;
  direction: 1 | -1;
  drawPileCount: number;
  pendingDraw: number;
  winner: number | null;
  lastAction: LastAction | null;
  playable: number[];
  canDraw: boolean;
  canPass: boolean;
  drawnCardId: number | null;
  canCallLast: boolean;
  canCatch: boolean;
}

export interface SeatView {
  name: string;
  bot: boolean;
  takenOver: boolean;
  connected: boolean;
}
export type Phase = 'lobby' | 'playing' | 'finished';
export interface RoomView {
  code: string;
  you: number;
  hostSeat: number;
  seats: SeatView[];
  phase: Phase;
  rules: Rules;
  game: GameView | null;
  turnEndsAt: number | null;
  turnMs: number;
  turnMsLeft: number | null;
  startMsLeft: number | null;
}

export type Ack = { ok: true } | { ok: false; error: string };
export interface Hello {
  playerId: string;
  name: string;
}

export interface ClientToServerEvents {
  playSolo(p: Hello & { rules?: Rules; opponents?: number }, ack: (a: Ack) => void): void;
  createRoom(p: Hello & { rules?: Rules }, ack: (a: Ack) => void): void;
  joinRoom(p: Hello & { code: string }, ack: (a: Ack) => void): void;
  addBot(): void;
  removeBot(name: string): void;
  start(): void;
  cancelStart(): void;
  resume(): void;
  move(m: Move): void;
}
export interface ServerToClientEvents {
  room(v: RoomView): void;
  notice(text: string): void;
  error(message: string): void;
}
export * from './timing';

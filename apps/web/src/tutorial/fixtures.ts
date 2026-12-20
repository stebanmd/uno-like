import type { Card, CardKind, Color, GameView, RoomView, SeatView } from '@lastcard/shared';

let nextId = 1;

export function card(kind: CardKind, color: Color | null, value: number | null = null): Card {
  return { id: nextId++, kind, color, value };
}

export const num = (color: Color, value: number) => card('number', color, value);

export const sampleHand = (): Card[] => [num('red', 3), num('blue', 7), card('skip', 'green'), num('yellow', 9), card('wild', null)];

export function seats(count: number): SeatView[] {
  return Array.from({ length: count }, (_, i) => ({ name: i === 0 ? 'You' : `Bot ${i}`, bot: i > 0, takenOver: false, connected: true }));
}

export function makeGame(overrides: Partial<GameView> = {}, players = 4): GameView {
  const hand = overrides.hand ?? sampleHand();
  return {
    hand,
    counts: Array.from({ length: players }, (_, i) => (i === 0 ? hand.length : 6)),
    top: num('red', 5),
    color: 'red',
    turn: 1,
    direction: 1,
    drawPileCount: 60,
    pendingDraw: 0,
    traps: 0,
    winner: null,
    lastAction: { seat: 3, move: 'draw' },
    playable: [],
    jumpIn: [],
    canDraw: false,
    canPass: false,
    drawnCardId: null,
    canCallLast: false,
    canCatch: false,
    canChallenge: false,
    ...overrides,
  };
}

export function makeRoom(game: Partial<GameView> = {}, overrides: Partial<RoomView> = {}): RoomView {
  const players = overrides.seats?.length ?? game.counts?.length ?? 4;
  return {
    code: 'DEMO',
    you: 0,
    hostSeat: 0,
    seats: seats(players),
    phase: 'playing',
    rules: { stacking: false, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
    game: makeGame(game, players),
    turnEndsAt: null,
    turnMsLeft: null,
    jumpInMsLeft: null,
    startMsLeft: null,
    turnMs: 15000,
    ...overrides,
  };
}

export function yourTurn(game: Partial<GameView> = {}, players = 4): Partial<GameView> {
  const hand = game.hand ?? sampleHand();
  const top = game.top ?? num('red', 5);
  const color = game.color ?? top.color;
  const matches = (c: Card) =>
    c.color === null || c.color === color || (c.kind === top.kind && (c.kind !== 'number' || c.value === top.value));
  const playable = hand.filter(matches).map(c => c.id);
  return {
    hand,
    top,
    turn: 0,
    playable,
    canDraw: true,
    counts: Array.from({ length: players }, (_, i) => (i === 0 ? hand.length : 6)),
    ...game,
  };
}

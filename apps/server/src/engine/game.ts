import { COLORS, DEFAULT_RULES, HAND_SIZE, type Card, type Color, type LastAction, type Move, type Rules } from '@lastcard/shared';
import { createDeck, shuffle, type Rng } from './deck';

export interface GameState {
  hands: Card[][];
  drawPile: Card[];
  discard: Card[];
  color: Color;
  turn: number;
  direction: 1 | -1;
  turnCount: number;
  drawnCardId: number | null;
  stacking: boolean;
  drawUntilMatch: boolean;
  pendingDraw: number;
  saidLast: boolean[];
  catchable: number | null;
  winner: number | null;
  lastAction: LastAction | null;
}

export function createGame(seatCount: number, rng: Rng = Math.random, rules: Rules = DEFAULT_RULES): GameState {
  let pile = shuffle(createDeck(), rng);
  const hands = Array.from({ length: seatCount }, () => pile.splice(0, HAND_SIZE));
  while (pile[0].kind !== 'number') pile = shuffle(pile, rng);
  const first = pile.shift()!;
  return {
    hands,
    drawPile: pile,
    discard: [first],
    color: first.color!,
    turn: 1 % seatCount,
    direction: 1,
    turnCount: 0,
    drawnCardId: null,
    stacking: rules.stacking,
    drawUntilMatch: rules.drawUntilMatch,
    pendingDraw: 0,
    saidLast: hands.map(() => false),
    catchable: null,
    winner: null,
    lastAction: null,
  };
}

export function topCard(state: GameState): Card {
  return state.discard[state.discard.length - 1];
}

function isWild(card: Card): boolean {
  return card.kind === 'wild' || card.kind === 'wild4';
}

function matches(state: GameState, card: Card): boolean {
  if (isWild(card) || card.color === state.color) return true;
  const top = topCard(state);
  return card.kind === 'number' ? top.kind === 'number' && top.value === card.value : top.kind === card.kind;
}

export const CARDS_GIVEN: Partial<Record<Card['kind'], number>> = { draw2: 2, wild4: 4 };

function stacksOn(state: GameState, card: Card): boolean {
  return card.kind === topCard(state).kind;
}

function playMoves(card: Card): Move[] {
  return isWild(card) ? COLORS.map(chosenColor => ({ type: 'play', cardId: card.id, chosenColor })) : [{ type: 'play', cardId: card.id }];
}

export function legalMoves(state: GameState, seat: number): Move[] {
  if (state.winner !== null) return [];
  const moves: Move[] = [];
  if (seat === state.turn) {
    const hand = state.hands[seat];
    if (state.pendingDraw > 0) {
      for (const card of hand) if (stacksOn(state, card)) moves.push(...playMoves(card));
      moves.push({ type: 'draw' });
    } else if (state.drawnCardId === null) {
      for (const card of hand) if (matches(state, card)) moves.push(...playMoves(card));
      moves.push({ type: 'draw' });
    } else {
      const drawn = hand.find(c => c.id === state.drawnCardId);
      if (drawn && matches(state, drawn)) moves.push(...playMoves(drawn));
      moves.push(state.drawUntilMatch ? { type: 'draw' } : { type: 'pass' });
    }
    const canPlay = moves.some(m => m.type === 'play');
    if (hand.length === 2 && canPlay && !state.saidLast[seat]) moves.push({ type: 'callLast' });
  }
  if (state.catchable !== null) moves.push(state.catchable === seat ? { type: 'callLast' } : { type: 'catch' });
  return moves;
}

export type MoveResult = { ok: true; state: GameState } | { ok: false; error: string };

const playedCardId = (m: Move) => (m.type === 'play' ? m.cardId : undefined);
const playedColor = (m: Move) => (m.type === 'play' ? m.chosenColor : undefined);

function sameMove(a: Move, b: Move): boolean {
  return a.type === b.type && playedCardId(a) === playedCardId(b) && playedColor(a) === playedColor(b);
}

function seatAfter(state: GameState, steps: number): number {
  const n = state.hands.length;
  return (((state.turn + state.direction * steps) % n) + n) % n;
}

function advance(state: GameState, steps: number): void {
  state.turn = seatAfter(state, steps);
  state.turnCount++;
  state.drawnCardId = null;
}

function drawCards(state: GameState, seat: number, count: number, rng: Rng): Card[] {
  const drawn: Card[] = [];
  for (let i = 0; i < count; i++) {
    if (state.drawPile.length === 0) {
      if (state.discard.length <= 1) break;
      const top = state.discard.pop()!;
      state.drawPile = shuffle(state.discard, rng);
      state.discard = [top];
    }
    const card = state.drawPile.pop()!;
    state.hands[seat].push(card);
    drawn.push(card);
  }
  return drawn;
}

function drawUntilMatch(state: GameState, seat: number, rng: Rng): Card[] {
  const drawn: Card[] = [];
  do {
    const [card] = drawCards(state, seat, 1, rng);
    if (!card) break;
    drawn.push(card);
  } while (!matches(state, drawn[drawn.length - 1]));
  return drawn;
}

function play(state: GameState, seat: number, cardId: number, chosenColor: Color | undefined, rng: Rng): void {
  const hand = state.hands[seat];
  const [card] = hand.splice(
    hand.findIndex(c => c.id === cardId),
    1,
  );
  state.discard.push(card);
  state.color = card.color ?? chosenColor!;
  state.lastAction = { seat, move: 'play', card };
  if (hand.length === 1 && !state.saidLast[seat]) state.catchable = seat;
  state.saidLast[seat] = false;
  if (hand.length === 0) {
    state.winner = seat;
    state.drawnCardId = null;
    return;
  }
  const given = CARDS_GIVEN[card.kind];
  if (given && state.stacking) {
    state.pendingDraw += given;
    return advance(state, 1);
  }
  switch (card.kind) {
    case 'reverse':
      state.direction = state.direction === 1 ? -1 : 1;
      return advance(state, 1);
    case 'skip':
      return advance(state, 2);
    case 'draw2':
    case 'wild4':
      drawCards(state, seatAfter(state, 1), given!, rng);
      return advance(state, 2);
    default:
      return advance(state, 1);
  }
}

export function applyMove(state: GameState, seat: number, move: Move, rng: Rng = Math.random): MoveResult {
  if (!legalMoves(state, seat).some(m => sameMove(m, move))) return { ok: false, error: 'That move is not allowed now' };
  const next = structuredClone(state);
  switch (move.type) {
    case 'play':
      next.catchable = null;
      play(next, seat, move.cardId, move.chosenColor, rng);
      break;
    case 'draw': {
      next.catchable = null;
      next.saidLast[seat] = false;
      if (next.pendingDraw > 0) {
        const count = next.pendingDraw;
        drawCards(next, seat, count, rng);
        next.pendingDraw = 0;
        next.lastAction = { seat, move: 'draw', count };
        advance(next, 1);
        break;
      }
      const drawn = next.drawUntilMatch ? drawUntilMatch(next, seat, rng) : drawCards(next, seat, 1, rng);
      const found = drawn.find(card => matches(next, card));
      next.lastAction = { seat, move: 'draw', ...(drawn.length > 1 && { count: drawn.length }) };
      if (found) next.drawnCardId = found.id;
      else advance(next, 1);
      break;
    }
    case 'pass':
      next.lastAction = { seat, move: 'pass' };
      advance(next, 1);
      break;
    case 'callLast':
      if (next.catchable === seat) next.catchable = null;
      else next.saidLast[seat] = true;
      next.lastAction = { seat, move: 'callLast' };
      break;
    case 'catch': {
      const target = next.catchable!;
      drawCards(next, target, 2, rng);
      next.catchable = null;
      next.lastAction = { seat, move: 'catch', target };
      break;
    }
  }
  return { ok: true, state: next };
}

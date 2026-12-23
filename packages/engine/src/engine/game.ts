import {
  COLORS,
  DEFAULT_RULES,
  HAND_SIZE,
  isChaotic,
  TRAP_CARDS,
  type Card,
  type Color,
  type LastAction,
  type Move,
  type Rules,
} from '@lastcard/shared';
import { createDeck, shuffle, type Rng } from './deck';

export interface GameState {
  hands: Card[][];
  drawPile: Card[];
  discard: Card[];
  color: Color | null;
  turn: number;
  direction: 1 | -1;
  turnCount: number;
  drawnCardId: number | null;
  stacking: boolean;
  drawUntilMatch: boolean;
  jumpIn: boolean;
  jumpable: boolean;
  challenge: boolean;
  challengeable: { seat: number; bluff: boolean } | null;
  traps: Card[];
  pendingDraw: number;
  saidLast: boolean[];
  catchable: number[];
  winner: number | null;
  lastAction: LastAction | null;
}

export function createGame(seatCount: number, rng: Rng = Math.random, rules: Rules = DEFAULT_RULES): GameState {
  let pile = shuffle(createDeck(rules.swapTwist, rules.chaoticCards), rng);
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
    jumpIn: rules.jumpIn,
    jumpable: false,
    challenge: rules.challenge,
    challengeable: null,
    traps: [],
    pendingDraw: 0,
    saidLast: hands.map(() => false),
    catchable: [],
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
  if (isWild(card) || isChaotic(card) || state.color === null || card.color === state.color) return true;
  const top = topCard(state);
  return card.kind === 'number' ? top.kind === 'number' && top.value === card.value : top.kind === card.kind;
}

export const CARDS_GIVEN: Partial<Record<Card['kind'], number>> = { draw2: 2, wild4: 4 };

const CHALLENGE_PENALTY = 2;
const BLAST_MAX = 2;

export const drawsDeferred = (state: GameState, kind: Card['kind']) =>
  state.stacking || (state.jumpIn && kind !== 'wild4') || (state.challenge && kind === 'wild4');

function stacksOn(state: GameState, card: Card): boolean {
  return state.stacking && card.kind === topCard(state).kind;
}

const neverJumpedOn = (card: Card) => isWild(card) || isChaotic(card) || card.kind === 'swap' || card.kind === 'twist';

function identical(a: Card, b: Card): boolean {
  return !neverJumpedOn(a) && a.kind === b.kind && a.color === b.color && a.value === b.value;
}

function canJumpIn(state: GameState, seat: number): boolean {
  return state.jumpable && (seat !== state.turn || (state.pendingDraw > 0 && !state.stacking));
}

function playMoves(state: GameState, seat: number, card: Card): Move[] {
  if (card.kind === 'swap')
    return state.hands.flatMap((_, swapWith) => (swapWith === seat ? [] : [{ type: 'play' as const, cardId: card.id, swapWith }]));
  return isWild(card) ? COLORS.map(chosenColor => ({ type: 'play', cardId: card.id, chosenColor })) : [{ type: 'play', cardId: card.id }];
}

export function favouriteColor(hand: Card[], fallback: Color): Color {
  const counts = new Map<Color, number>();
  for (const c of hand) if (c.color) counts.set(c.color, (counts.get(c.color) ?? 0) + 1);
  let best = fallback;
  for (const [color, n] of counts) if (n > (counts.get(best) ?? 0)) best = color;
  return best;
}

export function legalMoves(state: GameState, seat: number): Move[] {
  if (state.winner !== null) return [];
  const moves: Move[] = [];
  if (seat === state.turn) {
    const hand = state.hands[seat];
    if (state.pendingDraw > 0) {
      const stackable = hand.filter(card => stacksOn(state, card));
      for (const card of stackable) moves.push(...playMoves(state, seat, card));
      moves.push({ type: 'draw' });
      if (state.challengeable && stackable.length === 0) moves.push({ type: 'challenge' });
    } else if (state.drawnCardId === null) {
      for (const card of hand) if (matches(state, card)) moves.push(...playMoves(state, seat, card));
      moves.push({ type: 'draw' });
    } else {
      const drawn = hand.find(c => c.id === state.drawnCardId);
      if (drawn && matches(state, drawn)) moves.push(...playMoves(state, seat, drawn));
      moves.push(state.drawUntilMatch ? { type: 'draw' } : { type: 'pass' });
    }
  }
  if (canJumpIn(state, seat))
    for (const card of state.hands[seat]) if (identical(card, topCard(state))) moves.push({ type: 'jumpIn', cardId: card.id });
  const canPlay = moves.some(m => m.type === 'play' || m.type === 'jumpIn');
  if (state.hands[seat].length === 2 && canPlay && !state.saidLast[seat]) moves.push({ type: 'callLast' });
  if (state.catchable.includes(seat)) moves.push({ type: 'callLast' });
  if (state.catchable.some(owing => owing !== seat)) moves.push({ type: 'catch' });
  return moves;
}

export type MoveResult = { ok: true; state: GameState } | { ok: false; error: string };

const playedCardId = (m: Move) => (m.type === 'play' || m.type === 'jumpIn' ? m.cardId : undefined);
const playedColor = (m: Move) => (m.type === 'play' ? m.chosenColor : undefined);
const swappedWith = (m: Move) => (m.type === 'play' ? m.swapWith : undefined);

function sameMove(a: Move, b: Move): boolean {
  return a.type === b.type && playedCardId(a) === playedCardId(b) && playedColor(a) === playedColor(b) && swappedWith(a) === swappedWith(b);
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
    state.saidLast[seat] = false;
    drawn.push(card);
  }
  return drawn;
}

function springTrap(state: GameState, seat: number, rng: Rng): { sprung?: number; trapCards: number } {
  const trap = state.traps.shift();
  if (!trap) return { trapCards: 0 };
  const trapCards = drawCards(state, seat, TRAP_CARDS, rng).length;
  shuffleBackIn(state, trap, rng);
  return { sprung: seat, trapCards };
}

function shuffleBackIn(state: GameState, card: Card, rng: Rng): void {
  state.drawPile.splice(Math.floor(rng() * (state.drawPile.length + 1)), 0, card);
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

function moveHands(state: GameState, from: number[], to: number[]): void {
  const hands = from.map(seat => state.hands[seat]);
  to.forEach((seat, i) => {
    state.hands[seat] = hands[i];
    state.saidLast[seat] = false;
  });
  const inTurnOrder = state.hands.map((_, step) => seatAfter(state, step));
  state.catchable = inTurnOrder.filter(seat => to.includes(seat) && state.hands[seat].length === 1);
}

function play(state: GameState, seat: number, move: { cardId: number; chosenColor?: Color; swapWith?: number }, rng: Rng): void {
  const { cardId, chosenColor } = move;
  const hand = state.hands[seat];
  const [card] = hand.splice(
    hand.findIndex(c => c.id === cardId),
    1,
  );
  const startsChain = card.kind === 'wild4' && state.pendingDraw === 0;
  if (startsChain && state.challenge)
    state.challengeable = { seat, bluff: hand.some(c => !isWild(c) && !isChaotic(c) && matches(state, c)) };
  if (!isChaotic(card)) {
    state.discard.push(card);
    state.color = card.color ?? chosenColor!;
  }
  state.jumpable = state.jumpIn && !neverJumpedOn(card);
  state.lastAction = { seat, move: 'play', card, ...(move.swapWith !== undefined && { target: move.swapWith }) };
  if (hand.length === 1 && !state.saidLast[seat]) state.catchable = [seat];
  state.saidLast[seat] = false;
  if (hand.length === 0) {
    state.winner = seat;
    state.drawnCardId = null;
    state.jumpable = false;
    return;
  }
  const given = CARDS_GIVEN[card.kind];
  if (given && drawsDeferred(state, card.kind)) {
    state.pendingDraw += given;
    return advance(state, 1);
  }
  switch (card.kind) {
    case 'reverse':
      state.direction = state.direction === 1 ? -1 : 1;
      return advance(state, 1);
    case 'skip':
      return advance(state, 2);
    case 'swap':
      moveHands(state, [seat, move.swapWith!], [move.swapWith!, seat]);
      return advance(state, 1);
    case 'twist': {
      const seats = state.hands.map((_, i) => i);
      moveHands(
        state,
        seats,
        seats.map(s => (s + state.direction + seats.length) % seats.length),
      );
      return advance(state, 1);
    }
    case 'tnt': {
      const blast = state.hands.map((_, s) => drawCards(state, s, Math.floor(rng() * (BLAST_MAX + 1)), rng).length);
      state.catchable = state.catchable.filter(owing => state.hands[owing].length === 1);
      state.lastAction = { ...state.lastAction!, blast };
      for (const spent of [card, ...state.traps.splice(0)]) shuffleBackIn(state, spent, rng);
      return advance(state, 1);
    }
    case 'paint':
      state.color = null;
      shuffleBackIn(state, card, rng);
      return advance(state, 1);
    case 'trap':
      state.traps.push(card);
      return advance(state, 1);
    case 'draw2':
    case 'wild4': {
      const victim = seatAfter(state, 1);
      drawCards(state, victim, given!, rng);
      const { sprung } = springTrap(state, victim, rng);
      if (sprung !== undefined) state.lastAction = { ...state.lastAction!, sprung };
      return advance(state, 2);
    }
    default:
      return advance(state, 1);
  }
}

export function applyMove(state: GameState, seat: number, move: Move, rng: Rng = Math.random): MoveResult {
  if (!legalMoves(state, seat).some(m => sameMove(m, move))) return { ok: false, error: 'That move is not allowed now' };
  const next = structuredClone(state);
  switch (move.type) {
    case 'play':
      next.catchable = [];
      play(next, seat, move, rng);
      break;
    case 'jumpIn':
      next.catchable = [];
      if (!next.stacking) next.pendingDraw = 0;
      next.turn = seat;
      play(next, seat, move, rng);
      break;
    case 'draw': {
      next.catchable = [];
      next.saidLast[seat] = false;
      next.jumpable = false;
      if (next.pendingDraw > 0) {
        drawCards(next, seat, next.pendingDraw, rng);
        const { sprung, trapCards } = springTrap(next, seat, rng);
        const count = next.pendingDraw + trapCards;
        next.pendingDraw = 0;
        next.challengeable = null;
        next.lastAction = { seat, move: 'draw', count, ...(sprung !== undefined && { sprung }) };
        advance(next, 1);
        break;
      }
      const drawn = next.drawUntilMatch ? drawUntilMatch(next, seat, rng) : drawCards(next, seat, 1, rng);
      const { sprung, trapCards } = springTrap(next, seat, rng);
      const found = drawn.find(card => matches(next, card));
      const count = drawn.length + trapCards;
      next.lastAction = { seat, move: 'draw', ...(count > 1 && { count }), ...(sprung !== undefined && { sprung }) };
      if (found) next.drawnCardId = found.id;
      else advance(next, 1);
      break;
    }
    case 'pass':
      next.jumpable = false;
      next.lastAction = { seat, move: 'pass' };
      advance(next, 1);
      break;
    case 'callLast':
      if (next.catchable.includes(seat)) next.catchable = next.catchable.filter(owing => owing !== seat);
      else next.saidLast[seat] = true;
      next.lastAction = { seat, move: 'callLast' };
      break;
    case 'challenge': {
      const { seat: target, bluff } = next.challengeable!;
      const loser = bluff ? target : seat;
      const drawnByLoser = next.pendingDraw + (bluff ? 0 : CHALLENGE_PENALTY);
      drawCards(next, loser, drawnByLoser, rng);
      const { sprung, trapCards } = springTrap(next, loser, rng);
      const count = drawnByLoser + trapCards;
      next.catchable = [];
      next.jumpable = false;
      next.saidLast[loser] = false;
      next.pendingDraw = 0;
      next.challengeable = null;
      next.lastAction = { seat, move: 'challenge', target, bluff, count, ...(sprung !== undefined && { sprung }) };
      advance(next, 1);
      break;
    }
    case 'catch': {
      const target = next.catchable.find(owing => owing !== seat)!;
      drawCards(next, target, 2, rng);
      const { sprung, trapCards } = springTrap(next, target, rng);
      next.catchable = next.catchable.filter(owing => owing !== target);
      next.lastAction = { seat, move: 'catch', target, ...(sprung !== undefined && { sprung, count: 2 + trapCards }) };
      break;
    }
  }
  return { ok: true, state: next };
}

import {
  DEFAULT_RULES,
  MAX_SEATS,
  MIN_SEATS,
  timeline,
  type Ack,
  type LastAction,
  type Move,
  type Phase,
  type RoomView,
  type Rules,
} from '@lastcard/shared';
import { randomInt } from 'node:crypto';
import { BOT_NAMES } from './botNames';
import { shuffle, type Rng } from './engine/deck';
import { chooseMove } from './bot';
import { applyMove, CARDS_GIVEN, createGame, legalMoves, type GameState, type MoveResult } from './engine/game';
import { gameViewFor } from './engine/view';
import type { PlayEvent, PlayLogger } from './playLog';

export interface RoomOptions {
  turnMs: number;
  botDelayMs: [number, number];
  solo?: boolean;
  countdownMs?: number;
  rules?: Rules;
  rng?: Rng;
  onUpdate: () => void;
  onNotice: (text: string) => void;
  log?: PlayLogger;
  waitForAnimations?: boolean;
}

interface Seat {
  playerId: string | null;
  name: string;
  bot: boolean;
  takenOver: boolean;
  connected: boolean;
}

const BOT_CATCH_MS: [number, number] = [1000, 2000];
const BOT_PAUSE_AFTER_ANIMATIONS_MS = 700;

const cardsInHands = (state: GameState) => state.hands.reduce((total, hand) => total + hand.length, 0);

const cardsGiven = (action: LastAction, state: GameState) => (state.stacking ? 0 : (CARDS_GIVEN[action.card!.kind] ?? 0));

function handGrowthOwed(state: GameState): number {
  const action = state.lastAction;
  if (action?.move === 'draw') return action.count ?? 1;
  if (action?.move === 'catch') return 2;
  if (action?.move === 'play' && action.card) return cardsGiven(action, state) - 1;
  return 0;
}

function animationsAfter(state: GameState): number {
  const action = state.lastAction;
  if (!action) return 0;
  if (action.move === 'draw') return timeline({ type: 'draw', count: action.count }).endsAt;
  if (action.move === 'catch') return timeline({ type: 'catch' }).endsAt;
  if (action.move !== 'play' || !action.card) return 0;
  const { kind, color } = action.card;
  return timeline({ type: 'play', kind, draws: cardsGiven(action, state), reveal: color === null }).endsAt;
}
const OK: Ack = { ok: true };
const fail = (error: string): Ack => ({ ok: false, error });
const secureRandom: Rng = () => randomInt(2 ** 47) / 2 ** 47;

export class Room {
  seats: Seat[] = [];
  hostId: string | null = null;
  private replacedHostId: string | null = null;
  private startedAt = 0;
  phase: Phase = 'lobby';
  game: GameState | null = null;
  turnEndsAt: number | null = null;
  private timedTurn = -1;
  private startsAt: number | null = null;
  private countdownTimer: ReturnType<typeof setTimeout> | null = null;
  private botTimer: ReturnType<typeof setTimeout> | null = null;
  private turnTimer: ReturnType<typeof setTimeout> | null = null;
  private catchTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly rng: Rng;
  private readonly botNames: string[];
  readonly rules: Rules;

  constructor(
    readonly code: string,
    private readonly opts: RoomOptions,
  ) {
    this.rng = opts.rng ?? secureRandom;
    this.botNames = shuffle(BOT_NAMES, this.rng);
    this.rules = opts.rules ?? DEFAULT_RULES;
  }

  join(playerId: string, name: string): Ack {
    const existing = this.seatOf(playerId);
    if (existing >= 0) {
      this.seats[existing].connected = true;
      if (!this.hostIsConnected() || this.replacedHostId === playerId) this.makeHost(playerId);
      this.opts.onUpdate();
      return OK;
    }
    if (this.opts.solo && this.seats.length > 0) return fail('No room with that code');
    if (this.phase !== 'lobby') return fail('The game has already started');
    if (this.seats.length >= MAX_SEATS) return fail('The room is full');
    this.seats.push({ playerId, name, bot: false, takenOver: false, connected: true });
    this.hostId ??= playerId;
    this.opts.onUpdate();
    return OK;
  }

  disconnect(playerId: string): void {
    const seat = this.seatOf(playerId);
    if (seat < 0) return;
    if (this.phase === 'lobby') {
      this.seats.splice(seat, 1);
      if (this.cancelCountdown()) this.opts.onNotice('The start was cancelled because a player left');
      if (this.hostId === playerId) {
        this.hostId = null;
        this.handOverHost(seat);
      }
    } else {
      this.seats[seat].connected = false;
      if (this.hostId === playerId) this.handOverHost(seat + 1);
    }
    this.opts.onUpdate();
  }

  addBot(byPlayerId: string): Ack {
    if (this.hostId !== byPlayerId) return fail('Only the host can do that');
    if (this.phase !== 'lobby') return fail('The game has already started');
    if (this.startsAt !== null) return fail('The game is starting');
    if (this.seats.length >= MAX_SEATS) return fail('The room is full');
    const name = this.botNames.find(candidate => this.seats.every(s => s.name !== candidate))!;
    this.seats.push({ playerId: null, name, bot: true, takenOver: false, connected: true });
    this.opts.onUpdate();
    return OK;
  }

  removeBot(byPlayerId: string, name: string): Ack {
    if (this.hostId !== byPlayerId) return fail('Only the host can do that');
    if (this.phase !== 'lobby') return fail('The game has already started');
    if (this.startsAt !== null) return fail('The game is starting');
    const seat = this.seats.findIndex(s => s.bot && s.name === name);
    if (seat < 0) return fail('That seat is not a bot');
    this.seats.splice(seat, 1);
    this.opts.onUpdate();
    return OK;
  }

  start(byPlayerId: string): Ack {
    if (this.hostId !== byPlayerId) return fail('Only the host can do that');
    if (this.phase === 'playing') return fail('The game has already started');
    if (this.seats.length < MIN_SEATS) return fail(`Need ${MIN_SEATS} to ${MAX_SEATS} seats`);
    const delay = this.phase === 'lobby' && !this.opts.solo ? (this.opts.countdownMs ?? 0) : 0;
    if (delay <= 0) return this.begin();
    if (this.startsAt !== null) return fail('The game is already starting');
    this.startsAt = Date.now() + delay;
    this.countdownTimer = setTimeout(() => this.begin(), delay);
    this.opts.onUpdate();
    return OK;
  }

  cancelStart(byPlayerId: string): Ack {
    if (this.hostId !== byPlayerId) return fail('Only the host can do that');
    if (!this.cancelCountdown()) return fail('The game is not starting');
    this.opts.onUpdate();
    return OK;
  }

  private begin(): Ack {
    const wasCounting = this.cancelCountdown();
    if (this.seats.length < MIN_SEATS) {
      if (wasCounting) this.opts.onUpdate();
      return fail(`Need ${MIN_SEATS} to ${MAX_SEATS} seats`);
    }
    for (const s of this.seats) if (s.playerId) s.takenOver = !s.connected;
    this.clearTimers();
    this.timedTurn = -1;
    this.game = createGame(this.seats.length, this.rng, this.rules);
    this.phase = 'playing';
    this.startedAt = Date.now();
    this.record({
      type: 'start',
      seats: this.seats.map(({ name, bot }) => ({ name, bot })),
      host: this.seats[this.hostId === null ? -1 : this.seatOf(this.hostId)]?.name ?? '',
      rules: this.rules,
      top: this.game.discard.at(-1),
      color: this.game.color,
      next: this.seats[this.game.turn].name,
    });
    this.afterChange(timeline({ type: 'deal', seats: this.seats.length }).endsAt);
    return OK;
  }

  move(playerId: string, move: Move): Ack {
    const seat = this.seatOf(playerId);
    if (seat < 0 || this.phase !== 'playing' || !this.game) return fail('There is no game to play');
    if (this.seats[seat].takenOver) return fail('A bot is playing for you until the next round');
    const result = this.apply(seat, move);
    if (!result.ok) return fail(result.error);
    this.afterChange(animationsAfter(result.state));
    return OK;
  }

  resume(playerId: string): Ack {
    const seat = this.seatOf(playerId);
    if (seat < 0 || this.phase !== 'playing' || !this.seats[seat].takenOver) return fail('Your seat is not played by a bot');
    this.seats[seat].takenOver = false;
    if (this.replacedHostId === playerId) this.makeHost(playerId);
    this.record({ type: 'resume', seat, name: this.seats[seat].name });
    this.afterChange();
    return OK;
  }

  viewFor(playerId: string): RoomView {
    const you = this.seatOf(playerId);
    let game = this.game && you >= 0 ? gameViewFor(this.game, you) : null;
    if (game && this.seats[you].takenOver) {
      game = { ...game, playable: [], canDraw: false, canPass: false, drawnCardId: null, canCallLast: false, canCatch: false };
    }
    return {
      code: this.code,
      you,
      hostSeat: this.hostId === null ? -1 : this.seatOf(this.hostId),
      seats: this.seats.map(({ name, bot, takenOver, connected }) => ({ name, bot, takenOver, connected })),
      phase: this.phase,
      rules: this.rules,
      game,
      turnEndsAt: this.turnEndsAt,
      turnMs: this.opts.turnMs,
      turnMsLeft: this.turnEndsAt === null ? null : Math.max(0, this.turnEndsAt - Date.now()),
      startMsLeft: this.startsAt === null ? null : Math.max(0, this.startsAt - Date.now()),
    };
  }

  holdsSeat(playerId: string): boolean {
    return this.seatOf(playerId) >= 0;
  }

  hasOtherHumans(playerId: string): boolean {
    return this.seats.some(s => s.playerId !== null && s.playerId !== playerId);
  }

  connectedHumans(): number {
    return this.seats.filter(s => !s.bot && s.connected).length;
  }

  dispose(): void {
    this.clearTimers();
  }

  private seatOf(playerId: string): number {
    return this.seats.findIndex(s => s.playerId === playerId);
  }

  private hostIsConnected(): boolean {
    return this.seats.some(s => s.playerId !== null && s.playerId === this.hostId && s.connected);
  }

  private handOverHost(fromSeat: number): void {
    const n = this.seats.length;
    const inOrder = Array.from({ length: n }, (_, k) => this.seats[(fromSeat + k) % n]);
    const candidates = inOrder.filter(s => s.playerId && s.playerId !== this.hostId && s.connected);
    const next = candidates.find(s => !s.takenOver) ?? candidates[0];
    if (!next) return;
    this.replacedHostId ??= this.hostId;
    this.setHost(next.playerId!);
  }

  private makeHost(playerId: string): void {
    this.setHost(playerId);
    this.replacedHostId = null;
  }

  private setHost(playerId: string): void {
    if (this.hostId === playerId) return;
    this.hostId = playerId;
    const seat = this.seatOf(playerId);
    this.record({ type: 'host', seat, name: this.seats[seat].name });
  }

  private record(event: PlayEvent): void {
    this.opts.log?.(event);
  }

  private apply(seat: number, move: Move): MoveResult {
    const before = this.game!;
    const result = applyMove(before, seat, move, this.rng);
    if (!result.ok) return result;
    const game = (this.game = result.state);
    if (game.drawPile.length > before.drawPile.length) this.record({ type: 'reshuffle', drawPile: game.drawPile.length });
    if (cardsInHands(game) - cardsInHands(before) < handGrowthOwed(game)) this.record({ type: 'deckEmpty' });
    this.record({
      type: 'move',
      ...game.lastAction,
      name: this.seats[seat].name,
      bot: this.isBot(seat),
      color: game.color,
      counts: game.hands.map(hand => hand.length),
      next: this.seats[game.turn].name,
    });
    return result;
  }

  private afterChange(animationsMs = 0): void {
    const winner = this.game?.winner;
    if (winner != null) {
      const replacedHost = this.seats.find(s => s.playerId !== null && s.playerId === this.replacedHostId);
      if (replacedHost?.connected) this.makeHost(replacedHost.playerId!);
      const seconds = Math.round((Date.now() - this.startedAt) / 1000);
      this.record({ type: 'end', winner, name: this.seats[winner].name, turns: this.game!.turnCount, seconds });
      this.phase = 'finished';
      this.clearTimers();
      this.turnEndsAt = null;
    } else {
      this.schedule(this.opts.waitForAnimations === false ? 0 : animationsMs);
    }
    this.opts.onUpdate();
  }

  private schedule(animations: number): void {
    const game = this.game;
    if (this.phase !== 'playing' || !game) return;
    if (this.botTimer) clearTimeout(this.botTimer);
    this.botTimer = null;
    this.scheduleBotCatch(game);
    if (this.isBot(game.turn)) {
      this.clearTurnTimer();
      const [min, max] = this.opts.botDelayMs;
      const afterAnimations = animations > 0 ? animations + BOT_PAUSE_AFTER_ANIMATIONS_MS : 0;
      const delay = Math.max(min + this.rng() * (max - min), afterAnimations);
      this.botTimer = setTimeout(() => this.playBot(), delay);
    } else if (!this.opts.solo && game.turnCount !== this.timedTurn) {
      this.clearTurnTimer();
      const turnSeat = game.turn;
      const turnMs = animations + this.opts.turnMs;
      this.timedTurn = game.turnCount;
      this.turnEndsAt = Date.now() + turnMs;
      this.turnTimer = setTimeout(() => this.takeOver(turnSeat), turnMs);
    }
  }

  private playBot(): void {
    this.botTimer = null;
    const game = this.game!;
    const seat = game.turn;
    if (!this.apply(seat, chooseMove(gameViewFor(game, seat), this.rng)).ok) this.apply(seat, legalMoves(game, seat)[0]);
    this.afterChange(animationsAfter(this.game!));
  }

  private isBot(seat: number): boolean {
    return this.seats[seat].bot || this.seats[seat].takenOver;
  }

  private scheduleBotCatch(game: GameState): void {
    this.clearCatchTimer();
    const target = game.catchable;
    if (target === null || this.isBot(target)) return;
    const catchers = this.seats.flatMap((_, i) => (this.isBot(i) ? [i] : []));
    if (catchers.length === 0) return;
    const catcher = catchers[Math.floor(this.rng() * catchers.length)];
    const [min, max] = BOT_CATCH_MS;
    this.catchTimer = setTimeout(() => this.botCatch(catcher), min + this.rng() * (max - min));
  }

  private botCatch(seat: number): void {
    this.catchTimer = null;
    if (!this.apply(seat, { type: 'catch' }).ok) return;
    this.afterChange(animationsAfter(this.game!));
  }

  private clearCatchTimer(): void {
    if (this.catchTimer) clearTimeout(this.catchTimer);
    this.catchTimer = null;
  }

  private takeOver(seatIndex: number): void {
    this.turnTimer = null;
    const seat = this.seats[seatIndex];
    seat.takenOver = true;
    this.record({ type: 'takeOver', seat: seatIndex, name: seat.name });
    this.opts.onNotice(`${seat.name} is now played by a bot`);
    if (this.hostId === seat.playerId) this.handOverHost(seatIndex + 1);
    this.afterChange();
  }

  private clearTurnTimer(): void {
    if (this.turnTimer) clearTimeout(this.turnTimer);
    this.turnTimer = null;
    this.turnEndsAt = null;
    this.timedTurn = -1;
  }

  private cancelCountdown(): boolean {
    const wasCounting = this.startsAt !== null;
    if (this.countdownTimer) clearTimeout(this.countdownTimer);
    this.countdownTimer = null;
    this.startsAt = null;
    return wasCounting;
  }

  private clearTimers(): void {
    this.cancelCountdown();
    this.clearTurnTimer();
    this.clearCatchTimer();
    if (this.botTimer) clearTimeout(this.botTimer);
    this.botTimer = null;
  }
}

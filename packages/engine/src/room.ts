import {
  DEFAULT_RULES,
  FORCED_DRAW_MS,
  isChaotic,
  JUMP_IN_MS,
  MAX_SEATS,
  MIN_SEATS,
  timeline,
  TRAP_CARDS,
  type Ack,
  type LastAction,
  type Move,
  type Phase,
  type RoomView,
  type Rules,
} from '@lastcard/shared';
import { BOT_NAMES } from './botNames';
import { shuffle, type Rng } from './engine/deck';
import { chooseMove } from './bot';
import { applyMove, CARDS_GIVEN, createGame, drawsDeferred, legalMoves, type GameState, type MoveResult } from './engine/game';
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
  quit?: boolean;
}

const BOT_CATCH_MS: [number, number] = [600, 2000];
const BOT_JUMP_IN_MS: [number, number] = [900, 1100];
const BOT_JUMPS_IN = 0.65;
const BOT_PAUSE_AFTER_ANIMATIONS_MS = 700;

const cardsInHands = (state: GameState) => state.hands.reduce((total, hand) => total + hand.length, 0);

const cardsGiven = (action: LastAction, state: GameState) =>
  (drawsDeferred(state, action.card!.kind) ? 0 : (CARDS_GIVEN[action.card!.kind] ?? 0)) + (action.sprung === undefined ? 0 : TRAP_CARDS);

const blastTotal = (action: LastAction) => (action.blast ?? []).reduce((total, n) => total + n, 0);

function handGrowthOwed(state: GameState): number {
  const action = state.lastAction;
  if (action?.move === 'draw') return action.count ?? 1;
  if (action?.move === 'catch') return action.count ?? 2;
  if (action?.move === 'challenge') return action.count!;
  if (action?.move === 'play' && action.card) return state.winner === null ? cardsGiven(action, state) + blastTotal(action) - 1 : -1;
  return 0;
}

function animationsAfter(state: GameState): number {
  const action = state.lastAction;
  if (!action) return 0;
  const trap = action.sprung === undefined ? 0 : TRAP_CARDS;
  if (action.move === 'draw') return timeline({ type: 'draw', count: action.count, trap }).endsAt;
  if (action.move === 'catch') return timeline({ type: 'catch', count: action.count, trap }).endsAt;
  if (action.move === 'challenge') return timeline({ type: 'challenge', count: action.count!, trap }).endsAt;
  if (action.move !== 'play' || !action.card) return 0;
  const { kind, color } = action.card;
  const reveal = color === null && !isChaotic(action.card);
  return timeline({ type: 'play', kind, draws: cardsGiven(action, state), reveal, blast: Math.max(0, ...(action.blast ?? [])), trap })
    .endsAt;
}
const OK: Ack = { ok: true };
const fail = (error: string): Ack => ({ ok: false, error });
const secureRandom: Rng = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

export type RoomSnapshot = Pick<Room, 'seats' | 'hostId' | 'rules' | 'game'>;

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
  private botsWanted = 0;
  private countdownTimer: ReturnType<typeof setTimeout> | null = null;
  private botTimer: ReturnType<typeof setTimeout> | null = null;
  private turnTimer: ReturnType<typeof setTimeout> | null = null;
  private catchTimer: ReturnType<typeof setTimeout> | null = null;
  private forcedDrawTimer: ReturnType<typeof setTimeout> | null = null;
  private jumpTimers: ReturnType<typeof setTimeout>[] = [];
  private jumpInUntil: number | null = null;
  private readonly rng: Rng;
  private readonly botNames: string[];
  rules: Rules;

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
      if (this.phase === 'playing' && !this.seats[existing].connected) {
        this.record({ type: 'rejoin', seat: existing, name: this.seats[existing].name });
      }
      this.seats[existing].connected = true;
      this.seats[existing].quit = false;
      if (!this.hostIsConnected() || this.replacedHostId === playerId) this.makeHost(playerId);
      this.opts.onUpdate();
      return OK;
    }
    if (this.opts.solo && this.seats.length > 0) return fail('No room with that code');
    if (this.phase !== 'lobby') return fail('The game has already started');
    if (this.seats.length >= MAX_SEATS) return fail('The room is full');
    this.seats.push({ playerId, name: this.freeName(name), bot: false, takenOver: false, connected: true });
    this.hostId ??= playerId;
    if (this.replacedHostId === playerId) this.makeHost(playerId);
    this.opts.onUpdate();
    return OK;
  }

  snapshot(): RoomSnapshot {
    const { seats, hostId, rules, game } = this;
    return { seats, hostId, rules, game };
  }

  restore({ seats, hostId, rules, game }: RoomSnapshot): void {
    Object.assign(this, { seats, hostId, rules, game, phase: 'playing', startedAt: Date.now() });
    this.afterChange();
  }

  disconnect(playerId: string, quit = false): void {
    const seat = this.seatOf(playerId);
    if (seat < 0) return;
    if (this.phase === 'lobby') {
      this.seats.splice(seat, 1);
      if (this.cancelCountdown()) this.opts.onNotice('The start was cancelled because a player left');
      if (this.hostId === playerId) {
        if (!quit) this.replacedHostId ??= playerId;
        this.hostId = null;
        this.handOverHost(seat);
      }
    } else {
      if (this.phase === 'playing') this.record({ type: 'leave', seat, name: this.seats[seat].name, quit });
      this.seats[seat].connected = false;
      this.seats[seat].quit = quit;
      if (this.hostId === playerId) this.handOverHost(seat + 1);
    }
    this.opts.onUpdate();
  }

  start(byPlayerId: string, bots = 0): Ack {
    if (this.hostId !== byPlayerId) return fail('Only the host can do that');
    if (this.phase === 'playing') return fail('The game has already started');
    this.botsWanted = bots;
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
    this.cancelCountdown();
    const botsThatFit = Math.min(Math.max(this.botsWanted, MIN_SEATS - this.seats.length), MAX_SEATS - this.seats.length);
    for (let i = 0; i < botsThatFit; i++) this.seatBot();
    for (const s of this.seats) if (s.playerId) s.takenOver = !s.connected;
    this.clearTimers();
    this.timedTurn = -1;
    if (this.replacedHostId && this.seatOf(this.replacedHostId) < 0) this.replacedHostId = null;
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
    const jumpInMsLeft = this.jumpInUntil === null ? null : this.jumpInUntil - Date.now();
    const jumpInOpen = jumpInMsLeft !== null && jumpInMsLeft > 0;
    let game = this.game && you >= 0 ? gameViewFor(this.game, you) : null;
    if (game && !jumpInOpen) game = { ...game, jumpIn: [] };
    if (game && this.seats[you].takenOver) {
      game = {
        ...game,
        playable: [],
        jumpIn: [],
        canDraw: false,
        canPass: false,
        drawnCardId: null,
        canCallLast: false,
        canCatch: false,
        canChallenge: false,
      };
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
      jumpInMsLeft: jumpInOpen && game?.jumpIn.length ? jumpInMsLeft : null,
      startMsLeft: this.startsAt === null ? null : Math.max(0, this.startsAt - Date.now()),
    };
  }

  holdsSeat(playerId: string): boolean {
    return this.seatOf(playerId) >= 0;
  }

  everyHumanQuit(): boolean {
    return this.seats.every(s => s.bot || s.quit);
  }

  connectedHumans(): number {
    return this.seats.filter(s => !s.bot && s.connected).length;
  }

  dispose(): void {
    this.clearTimers();
  }

  private freeName(name: string): string {
    let free = name;
    for (let n = 2; this.seats.some(s => s.name === free); n++) free = `${name} ${n}`;
    return free;
  }

  private seatBot(): void {
    const name = this.botNames.find(candidate => this.seats.every(s => s.name !== candidate))!;
    this.seats.push({ playerId: null, name, bot: true, takenOver: false, connected: true });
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
    if (move.type === 'jumpIn' && (this.jumpInUntil === null || Date.now() > this.jumpInUntil))
      return { ok: false, error: 'Too late to jump in' };
    const result = applyMove(before, seat, move, this.rng);
    if (!result.ok) return result;
    const game = (this.game = result.state);
    if (!game.jumpable) this.jumpInUntil = null;
    else if (move.type === 'play' || move.type === 'jumpIn') this.jumpInUntil = Date.now() + JUMP_IN_MS;
    if (game.discard.length < before.discard.length) this.record({ type: 'reshuffle', drawPile: game.drawPile.length });
    if (cardsInHands(game) - cardsInHands(before) < handGrowthOwed(game)) this.record({ type: 'deckEmpty' });
    this.record({
      type: 'move',
      ...game.lastAction,
      ...(move.type === 'jumpIn' && { jumpIn: true }),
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
    this.scheduleBotJumpIns(game);
    this.scheduleForcedDraw(game);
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
    if (!this.apply(seat, chooseMove(gameViewFor(game, seat), this.rng, game.challenge)).ok) this.apply(seat, legalMoves(game, seat)[0]);
    this.afterChange(animationsAfter(this.game!));
  }

  private isBot(seat: number): boolean {
    return this.seats[seat].bot || this.seats[seat].takenOver;
  }

  private scheduleBotCatch(game: GameState): void {
    this.clearCatchTimer();
    if (game.catchable.every(seat => this.isBot(seat))) return;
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

  private scheduleBotJumpIns(game: GameState): void {
    this.clearJumpTimers();
    if (this.jumpInUntil === null) return;
    const [min, max] = BOT_JUMP_IN_MS;
    for (let seat = 0; seat < this.seats.length; seat++) {
      const jump = legalMoves(game, seat).find(m => m.type === 'jumpIn');
      if (!jump || !this.isBot(seat) || this.rng() >= BOT_JUMPS_IN) continue;
      this.jumpTimers.push(setTimeout(() => this.botJumpIn(seat, jump), min + this.rng() * (max - min)));
    }
  }

  private botJumpIn(seat: number, jump: Move): void {
    if (!this.apply(seat, jump).ok) return;
    this.afterChange(animationsAfter(this.game!));
  }

  private clearJumpTimers(): void {
    this.jumpTimers.forEach(clearTimeout);
    this.jumpTimers = [];
  }

  private scheduleForcedDraw(game: GameState): void {
    if (this.forcedDrawTimer) clearTimeout(this.forcedDrawTimer);
    this.forcedDrawTimer = null;
    const seat = game.turn;
    if (game.pendingDraw === 0 || legalMoves(game, seat).some(m => m.type === 'play' || m.type === 'challenge')) return;
    this.forcedDrawTimer = setTimeout(() => {
      this.forcedDrawTimer = null;
      if (this.apply(seat, { type: 'draw' }).ok) this.afterChange(animationsAfter(this.game!));
    }, FORCED_DRAW_MS);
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
    this.clearJumpTimers();
    this.jumpInUntil = null;
    if (this.forcedDrawTimer) clearTimeout(this.forcedDrawTimer);
    this.forcedDrawTimer = null;
    if (this.botTimer) clearTimeout(this.botTimer);
    this.botTimer = null;
  }
}

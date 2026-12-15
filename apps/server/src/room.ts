import type { Ack, Move, Phase, RoomView } from '@lastcard/shared';
import type { Rng } from './engine/deck';
import { chooseMove } from './bot';
import { applyMove, createGame, legalMoves, type GameState } from './engine/game';
import { gameViewFor } from './engine/view';

export interface RoomOptions {
  turnMs: number; botDelayMs: [number, number]; solo?: boolean; rng?: Rng;
  onUpdate: () => void; onNotice: (text: string) => void;
}

export interface Seat { playerId: string | null; name: string; bot: boolean; takenOver: boolean; connected: boolean }

const MIN_SEATS = 4;
const BOT_CATCH_MS: [number, number] = [1000, 2000];
const MAX_SEATS = 6;
const OK: Ack = { ok: true };
const fail = (error: string): Ack => ({ ok: false, error });

export class Room {
  seats: Seat[] = [];
  hostId: string | null = null;
  phase: Phase = 'lobby';
  game: GameState | null = null;
  turnEndsAt: number | null = null;
  private botsAdded = 0;
  private timedTurn = -1;
  private botTimer: ReturnType<typeof setTimeout> | null = null;
  private turnTimer: ReturnType<typeof setTimeout> | null = null;
  private catchTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly rng: Rng;

  constructor(readonly code: string, private readonly opts: RoomOptions) {
    this.rng = opts.rng ?? Math.random;
  }

  join(playerId: string, name: string): Ack {
    const existing = this.seatOf(playerId);
    if (existing >= 0) {
      this.seats[existing].connected = true;
      if (!this.hostIsConnected()) this.hostId = playerId;
      this.opts.onUpdate();
      return OK;
    }
    if (this.opts.solo && this.seats.length > 0) return fail('This is a private game');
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
    if (this.seats.length >= MAX_SEATS) return fail('The room is full');
    this.seats.push({ playerId: null, name: `Bot ${++this.botsAdded}`, bot: true, takenOver: false, connected: true });
    this.opts.onUpdate();
    return OK;
  }

  removeBot(byPlayerId: string, seat: number): Ack {
    if (this.hostId !== byPlayerId) return fail('Only the host can do that');
    if (this.phase !== 'lobby') return fail('The game has already started');
    if (!this.seats[seat]?.bot) return fail('That seat is not a bot');
    this.seats.splice(seat, 1);
    this.opts.onUpdate();
    return OK;
  }

  start(byPlayerId: string): Ack {
    if (this.hostId !== byPlayerId) return fail('Only the host can do that');
    if (this.phase === 'playing') return fail('The game has already started');
    if (this.seats.length < MIN_SEATS || this.seats.length > MAX_SEATS) return fail(`Need ${MIN_SEATS} to ${MAX_SEATS} seats`);
    for (const s of this.seats) if (s.takenOver && s.connected) s.takenOver = false;
    this.clearTimers();
    this.timedTurn = -1;
    this.game = createGame(this.seats.length, this.rng);
    this.phase = 'playing';
    this.afterChange();
    return OK;
  }

  move(playerId: string, move: Move): Ack {
    const seat = this.seatOf(playerId);
    if (seat < 0 || this.phase !== 'playing' || !this.game) return fail('There is no game to play');
    if (this.seats[seat].takenOver) return fail('A bot is playing for you until the next round');
    const result = applyMove(this.game, seat, move, this.rng);
    if (!result.ok) return fail(result.error);
    this.game = result.state;
    this.afterChange();
    return OK;
  }

  viewFor(playerId: string): RoomView {
    const you = this.seatOf(playerId);
    let game = this.game && you >= 0 ? gameViewFor(this.game, you) : null;
    if (game && this.seats[you].takenOver) {
      game = { ...game, playable: [], canDraw: false, canPass: false, canCallLast: false, canCatch: false };
    }
    return {
      code: this.code,
      you,
      hostSeat: this.hostId === null ? -1 : this.seatOf(this.hostId),
      seats: this.seats.map(({ name, bot, takenOver, connected }) => ({ name, bot, takenOver, connected })),
      phase: this.phase,
      game,
      turnEndsAt: this.turnEndsAt,
    };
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
    if (next) this.hostId = next.playerId;
  }

  private afterChange(): void {
    if (this.game?.winner != null) {
      this.phase = 'finished';
      this.clearTimers();
      this.turnEndsAt = null;
    } else {
      this.schedule();
    }
    this.opts.onUpdate();
  }

  private schedule(): void {
    const game = this.game;
    if (this.phase !== 'playing' || !game) return;
    if (this.botTimer) clearTimeout(this.botTimer);
    this.botTimer = null;
    this.scheduleBotCatch(game);
    const seat = this.seats[game.turn];
    if (seat.bot || seat.takenOver) {
      this.clearTurnTimer();
      const [min, max] = this.opts.botDelayMs;
      this.botTimer = setTimeout(() => this.playBot(), min + this.rng() * (max - min));
    } else if (!this.opts.solo && game.turnCount !== this.timedTurn) {
      this.clearTurnTimer();
      const turnSeat = game.turn;
      this.timedTurn = game.turnCount;
      this.turnEndsAt = Date.now() + this.opts.turnMs;
      this.turnTimer = setTimeout(() => this.takeOver(turnSeat), this.opts.turnMs);
    }
  }

  private playBot(): void {
    this.botTimer = null;
    const game = this.game!;
    const seat = game.turn;
    let result = applyMove(game, seat, chooseMove(gameViewFor(game, seat), this.rng), this.rng);
    if (!result.ok) result = applyMove(game, seat, legalMoves(game, seat)[0], this.rng);
    if (result.ok) this.game = result.state;
    this.afterChange();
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
    const result = applyMove(this.game!, seat, { type: 'catch' }, this.rng);
    if (!result.ok) return;
    this.game = result.state;
    this.afterChange();
  }

  private clearCatchTimer(): void {
    if (this.catchTimer) clearTimeout(this.catchTimer);
    this.catchTimer = null;
  }

  private takeOver(seatIndex: number): void {
    this.turnTimer = null;
    const seat = this.seats[seatIndex];
    seat.takenOver = true;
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

  private clearTimers(): void {
    this.clearTurnTimer();
    this.clearCatchTimer();
    if (this.botTimer) clearTimeout(this.botTimer);
    this.botTimer = null;
  }
}

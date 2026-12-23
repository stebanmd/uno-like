import { FORCED_DRAW_MS, JUMP_IN_MS, timeline } from '@lastcard/shared';
import { legalMoves } from './engine/game';
import { card, makeState, mulberry32 } from './engine/testUtils';
import { Room, type RoomOptions } from './room';

const NAMES = ['Ana', 'Bea', 'Cid', 'Dee'];
const dealMs = timeline({ type: 'deal', seats: 4 }).endsAt;
let opts: RoomOptions;

beforeEach(() => {
  vi.useFakeTimers();
  opts = { turnMs: 15000, botDelayMs: [1000, 1800], onUpdate: vi.fn(), onNotice: vi.fn() };
});
afterEach(() => vi.useRealTimers());

function humanRoom(ids: string[]): Room {
  const room = new Room('ABCD', opts);
  ids.forEach((id, i) => room.join(id, NAMES[i]));
  return room;
}

function playUntilFinished(room: Room): void {
  for (let i = 0; i < 6000 && room.phase !== 'finished'; i++) vi.advanceTimersByTime(1000);
}

describe('waiting for the animations', () => {
  it('bots wait until the cards are dealt', () => {
    const room = humanRoom(['p1']);
    room.start('p1');
    vi.advanceTimersByTime(dealMs);
    expect(room.game!.lastAction).toBeNull();
    vi.advanceTimersByTime(1000);
    expect(room.game!.lastAction?.seat).toBe(1);
    room.dispose();
  });

  it('starts the turn clock once the cards are dealt', () => {
    const room = humanRoom(['p1', 'p2']);
    room.start('p1');
    expect(room.viewFor('p2')).toMatchObject({ turnMs: 15000, turnMsLeft: dealMs + 15000 });
    room.dispose();
  });

  it('starts the next turn clock once a draw four has played out', () => {
    const room = humanRoom(['p1', 'p2', 'p3', 'p4']);
    room.start('p1');
    const drawFour = card('wild4', null);
    room.game = makeState({
      hands: [[card('number', 'red', 1)], [drawFour, card('number', 'red', 2)], [card('number', 'red', 3)], [card('number', 'red', 4)]],
      turn: 1,
    });
    room.move('p2', { type: 'play', cardId: drawFour.id, chosenColor: 'blue' });
    const sequence = timeline({ type: 'play', kind: 'wild4', draws: 4, reveal: true }).endsAt;
    expect(room.viewFor('p4').turnMsLeft).toBe(sequence + 15000);
    room.dispose();
  });
});

it('bots move after their delay', () => {
  const room = humanRoom(['p1']);
  room.start('p1');
  expect(room.game!.turn).toBe(1);
  vi.mocked(opts.onUpdate).mockClear();
  vi.advanceTimersByTime(dealMs + 1000);
  expect(room.game!.lastAction?.seat).toBe(1);
  expect(opts.onUpdate).toHaveBeenCalled();
  room.dispose();
});

it('an idle human is taken over after the turn timer with a notice', () => {
  const room = humanRoom(['p1', 'p2']);
  room.start('p1');
  expect(room.turnEndsAt).toBe(Date.now() + dealMs + 15000);
  vi.advanceTimersByTime(dealMs + 14999);
  expect(room.seats[1].takenOver).toBe(false);
  vi.advanceTimersByTime(1);
  expect(room.seats[1].takenOver).toBe(true);
  expect(opts.onNotice).toHaveBeenCalledWith('Bea is now played by a bot');
  vi.advanceTimersByTime(1800);
  expect(room.game!.lastAction?.seat).toBe(1);
  room.dispose();
});

it('a disconnected player who returns before the timer keeps the seat', () => {
  const room = humanRoom(['p1', 'p2']);
  room.start('p1');
  room.disconnect('p2');
  vi.advanceTimersByTime(10000);
  room.join('p2', 'Bea');
  expect(room.seats[1]).toMatchObject({ connected: true, takenOver: false });
  room.dispose();
});

it('a human move resets the timer for the next human', () => {
  const room = humanRoom(['p1', 'p2']);
  room.start('p1');
  vi.advanceTimersByTime(10000);
  expect(room.move('p2', { type: 'draw' }).ok).toBe(true);
  if (room.game!.turn === 1) room.move('p2', { type: 'pass' });
  expect(room.seats[1].takenOver).toBe(false);
  vi.advanceTimersByTime(6000);
  expect(room.seats[1].takenOver).toBe(false);
  room.dispose();
});

it('a taken-over player who returns watches but cannot move', () => {
  const room = humanRoom(['p1', 'p2']);
  room.start('p1');
  room.disconnect('p2');
  vi.advanceTimersByTime(dealMs + 15000);
  expect(room.join('p2', 'Bea').ok).toBe(true);
  expect(room.seats[1]).toMatchObject({ connected: true, takenOver: true });
  expect(room.move('p2', { type: 'draw' }).ok).toBe(false);
  const game = room.viewFor('p2').game!;
  expect(game.canDraw || game.canPass || game.canCatch || game.canCallLast || game.playable.length > 0).toBe(false);
  room.dispose();
});

it('a taken-over player takes the seat back and gets a full turn', () => {
  const log = vi.fn();
  opts.log = log;
  const room = humanRoom(['p1', 'p2']);
  room.start('p1');
  vi.advanceTimersByTime(dealMs + 15000);
  expect(room.seats[1].takenOver).toBe(true);
  room.game = { ...room.game!, turn: 1 };
  expect(room.resume('p2')).toEqual({ ok: true });
  expect(room.seats[1].takenOver).toBe(false);
  expect(room.viewFor('p2').turnMsLeft).toBe(15000);
  expect(log).toHaveBeenCalledWith(expect.objectContaining({ type: 'resume', name: 'Bea' }));
  vi.advanceTimersByTime(14000);
  expect(room.game!.turn).toBe(1);
  expect(room.move('p2', { type: 'draw' }).ok).toBe(true);
  room.dispose();
});

it('only a taken-over player can take a seat back', () => {
  const room = humanRoom(['p1', 'p2']);
  expect(room.resume('p2').ok).toBe(false);
  room.start('p1');
  expect(room.resume('p2').ok).toBe(false);
  room.dispose();
});

it('host passes on when the host is taken over', () => {
  const room = new Room('ABCD', opts);
  room.join('p1', 'Ana');
  room.join('p2', 'Bea');
  room.start('p1');
  for (let i = 0; i < 300 && !room.seats[0].takenOver; i++) {
    if (room.game!.turn === 1) room.move('p2', room.viewFor('p2').game!.canDraw ? { type: 'draw' } : { type: 'pass' });
    vi.advanceTimersByTime(1000);
  }
  expect(room.seats[0].takenOver).toBe(true);
  expect(room.viewFor('p1').hostSeat).toBe(1);
  room.dispose();
});

function hostTakenOver(): Room {
  const room = new Room('ABCD', opts);
  room.join('p1', 'Ana');
  room.join('p2', 'Bea');
  room.start('p1');
  for (let i = 0; i < 300 && !room.seats[0].takenOver; i++) {
    if (room.game!.turn === 1) room.move('p2', room.viewFor('p2').game!.canDraw ? { type: 'draw' } : { type: 'pass' });
    vi.advanceTimersByTime(1000);
  }
  expect(room.seats[0].takenOver).toBe(true);
  expect(room.viewFor('p1').hostSeat).toBe(1);
  return room;
}

function finishWithBeaPlaying(room: Room): void {
  for (let i = 0; i < 6000 && room.phase !== 'finished'; i++) {
    if (room.game!.turn === 1) room.move('p2', legalMoves(room.game!, 1)[0]);
    vi.advanceTimersByTime(1000);
  }
  expect(room.seats[1].takenOver).toBe(false);
}

describe('a host replaced by a bot', () => {
  it('stays host when no other person is in the room', () => {
    const room = humanRoom(['p1']);
    room.start('p1');
    for (let i = 0; i < 300 && !room.seats[0].takenOver; i++) vi.advanceTimersByTime(1000);
    expect(room.seats[0].takenOver).toBe(true);
    expect(room.viewFor('p1').hostSeat).toBe(0);
    room.dispose();
  });

  it('is host again after pressing I am back', () => {
    const room = hostTakenOver();
    room.resume('p1');
    expect(room.viewFor('p1').hostSeat).toBe(0);
    room.dispose();
  });

  it('logs each change of host', () => {
    const log = vi.fn();
    opts.log = log;
    const room = hostTakenOver();
    room.resume('p1');
    const hosts = log.mock.calls.map(([event]) => event).filter(event => event.type === 'host');
    expect(hosts).toEqual([expect.objectContaining({ seat: 1, name: 'Bea' }), expect.objectContaining({ seat: 0, name: 'Ana' })]);
    room.dispose();
  });

  it('is host again after reconnecting', () => {
    const room = hostTakenOver();
    room.disconnect('p1');
    room.join('p1', 'Ana');
    expect(room.viewFor('p1').hostSeat).toBe(0);
    room.dispose();
  });

  it('is host again when the round ends, if still connected', () => {
    const room = hostTakenOver();
    finishWithBeaPlaying(room);
    expect(room.viewFor('p1').hostSeat).toBe(0);
    room.dispose();
  });

  it('stays replaced when the round ends while disconnected', () => {
    const room = hostTakenOver();
    room.disconnect('p1');
    finishWithBeaPlaying(room);
    expect(room.viewFor('p2').hostSeat).toBe(1);
    room.dispose();
  });
});

it('plays to a finish with bots only', () => {
  const room = humanRoom(['p1']);
  room.start('p1');
  playUntilFinished(room);
  expect(room.phase).toBe('finished');
  expect(room.game!.winner).not.toBeNull();
  expect(room.turnEndsAt).toBeNull();
  room.dispose();
});

it('the next round gives connected taken-over seats back', () => {
  const room = humanRoom(['p1', 'p2', 'p3']);
  room.start('p1');
  room.disconnect('p3');
  playUntilFinished(room);
  expect(room.seats[1].takenOver).toBe(true);
  expect(room.seats[2].takenOver).toBe(true);
  const host = room.seats[room.viewFor('p1').hostSeat].playerId!;
  expect(room.start(host)).toEqual({ ok: true });
  expect(room.seats[1].takenOver).toBe(false);
  expect(room.seats[2].takenOver).toBe(true);
  room.dispose();
});

it('a player who left at round end starts the next round as a bot', () => {
  const room = humanRoom(['p1', 'p2']);
  room.start('p1');
  const lastCard = card('number', 'red', 1);
  room.game = makeState({
    hands: [[lastCard], [card('number', 'red', 2)], [card('number', 'red', 3)], [card('number', 'red', 4)]],
    turn: 0,
  });
  room.move('p1', { type: 'play', cardId: lastCard.id });
  room.disconnect('p2');
  room.start('p1');
  expect(room.seats[1].takenOver).toBe(true);
  room.dispose();
});

it('host leaves at round end and the taken-over guest can start', () => {
  const room = humanRoom(['p1', 'p2']);
  room.start('p1');
  playUntilFinished(room);
  room.disconnect('p1');
  expect(room.start('p2')).toEqual({ ok: true });
  room.dispose();
});

it('a reconnecting player becomes host when the host is gone', () => {
  const room = humanRoom(['p1', 'p2']);
  room.start('p1');
  room.disconnect('p2');
  room.disconnect('p1');
  room.join('p2', 'Bea');
  expect(room.viewFor('p2').hostSeat).toBe(1);
  room.dispose();
});

it('dispose stops all timers', () => {
  const room = humanRoom(['p1']);
  room.start('p1');
  room.dispose();
  vi.mocked(opts.onUpdate).mockClear();
  vi.advanceTimersByTime(60000);
  expect(opts.onUpdate).not.toHaveBeenCalled();
});

it('a solo game never times out the human', () => {
  const room = new Room('SOLO', { ...opts, solo: true });
  room.join('p1', 'Ana');
  room.start('p1');
  for (let i = 0; i < 120 && room.game!.turn !== 0; i++) vi.advanceTimersByTime(1000);
  expect(room.game!.turn).toBe(0);
  expect(room.turnEndsAt).toBeNull();
  vi.advanceTimersByTime(60_000);
  expect(room.seats[0].takenOver).toBe(false);
  expect(room.game!.turn).toBe(0);
  room.dispose();
});

const red = (value: number) => card('number', 'red', value);

function soloRoomWithHand(rng: () => number) {
  opts = { ...opts, botDelayMs: [5000, 5000], rng };
  const room = humanRoom(['p1']);
  room.start('p1');
  const toPlay = red(1);
  room.game = makeState({ hands: [[toPlay, red(2)], [red(3), red(4)], [red(5)], [red(6)]], turn: 0 });
  return { room, toPlay };
}

function loggedRoom(log: RoomOptions['log'], discard: ReturnType<typeof red>[]): Room {
  const room = new Room('ABCD', { ...opts, log });
  room.join('p1', 'Ana');
  room.start('p1');
  room.game = makeState({ hands: [[red(9)], [red(3)], [red(4)], [red(6)]], turn: 0, drawPile: [], discard, color: 'blue' });
  return room;
}

describe('logging the deck', () => {
  it('logs a reshuffle when the draw pile runs out', () => {
    const log = vi.fn();
    const room = loggedRoom(log, [red(1), red(2), card('number', 'blue', 5)]);
    room.move('p1', { type: 'draw' });
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ type: 'reshuffle', drawPile: 1 }));
    room.dispose();
  });

  it('logs when both piles are empty and a draw comes up short', () => {
    const log = vi.fn();
    const room = loggedRoom(log, [card('number', 'blue', 5)]);
    room.move('p1', { type: 'draw' });
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ type: 'deckEmpty' }));
    room.dispose();
  });

  it('logs no short draw when the winning card is a +4', () => {
    const log = vi.fn();
    const room = new Room('ABCD', { ...opts, log });
    room.join('p1', 'Ana');
    room.start('p1');
    const wild4 = card('wild4', null);
    room.game = makeState({ hands: [[wild4], [red(3)], [red(4)], [red(6)]], turn: 0 });
    room.move('p1', { type: 'play', cardId: wild4.id, chosenColor: 'blue' });
    expect(room.game!.winner).toBe(0);
    expect(log).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'deckEmpty' }));
    room.dispose();
  });

  it('logs neither a reshuffle nor a short draw when a TNT goes off and returns to the deck', () => {
    const log = vi.fn();
    const room = new Room('ABCD', { ...opts, log });
    room.join('p1', 'Ana');
    room.start('p1');
    const tnt = card('tnt', null);
    room.game = makeState({ hands: [[tnt, red(9)], [red(3)], [red(4)], [red(6)]], turn: 0, color: 'red' });
    room.move('p1', { type: 'play', cardId: tnt.id });
    expect(room.game!.lastAction!.blast).toHaveLength(4);
    expect(log).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'reshuffle' }));
    expect(log).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'deckEmpty' }));
    room.dispose();
  });
});

describe('catching a missing last card call', () => {
  it('a bot catches a human who forgot within 2 s', () => {
    const { room, toPlay } = soloRoomWithHand(() => 0);
    room.move('p1', { type: 'play', cardId: toPlay.id });
    vi.advanceTimersByTime(2000);
    expect(room.game!.hands[0]).toHaveLength(3);
    expect(room.game!.lastAction).toMatchObject({ move: 'catch', target: 0 });
    room.dispose();
  });

  it('a human who calls late is not caught', () => {
    const { room, toPlay } = soloRoomWithHand(() => 0);
    room.move('p1', { type: 'play', cardId: toPlay.id });
    room.move('p1', { type: 'callLast' });
    vi.advanceTimersByTime(3000);
    expect(room.game!.hands[0]).toHaveLength(1);
    room.dispose();
  });

  it('bots never catch a bot that forgot', () => {
    opts = { ...opts, botDelayMs: [5000, 5000], rng: () => 0.9 };
    const room = humanRoom(['p1']);
    room.start('p1');
    room.game = makeState({ hands: [[red(1), red(2), red(3)], [red(4), red(5)], [red(6)], [red(7)]], turn: 1 });
    vi.advanceTimersByTime(5000);
    expect(room.game!.catchable).toEqual([1]);
    vi.advanceTimersByTime(3000);
    expect(room.game!.hands[1]).toHaveLength(1);
    room.dispose();
  });
});

it('logs the round start, every move, take-overs and the winner', () => {
  const log = vi.fn();
  opts.log = log;
  const room = humanRoom(['p1', 'p2']);
  room.start('p1');
  playUntilFinished(room);
  const events = log.mock.calls.map(([event]) => event);
  expect(events[0]).toMatchObject({
    type: 'start',
    seats: [{ name: 'Ana', bot: false }, { name: 'Bea', bot: false }, { bot: true }, { bot: true }],
  });
  expect(events).toContainEqual(expect.objectContaining({ type: 'takeOver', name: 'Bea' }));
  expect(events).toContainEqual(
    expect.objectContaining({ type: 'move', move: 'play', name: expect.any(String), counts: expect.any(Array) }),
  );
  expect(events.at(-1)).toEqual(
    expect.objectContaining({
      type: 'end',
      winner: room.game!.winner,
      name: room.seats[room.game!.winner!].name,
      seconds: expect.any(Number),
    }),
  );
  room.dispose();
});

it('tells players how long the turn has left, so their own clocks do not matter', () => {
  const room = humanRoom(['p1', 'p2']);
  room.start('p1');
  expect(room.viewFor('p1').turnMsLeft).toBe(dealMs + 15000);
  vi.advanceTimersByTime(4000);
  expect(room.viewFor('p1').turnMsLeft).toBe(dealMs + 11000);
  room.dispose();
});

function stackingRoom(log: RoomOptions['log']): Room {
  const room = new Room('ABCD', {
    ...opts,
    rules: { stacking: true, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
    log,
  });
  room.join('p1', 'Ana');
  return room;
}

describe('house rules', () => {
  it('shows the room rules to every player', () => {
    const room = stackingRoom(undefined);
    expect(room.viewFor('p1').rules).toEqual({
      stacking: true,
      drawUntilMatch: false,
      jumpIn: false,
      challenge: false,
      swapTwist: false,
      chaoticCards: false,
    });
    expect(new Room('EFGH', opts).viewFor('p1').rules).toEqual({
      stacking: false,
      drawUntilMatch: false,
      jumpIn: false,
      challenge: false,
      swapTwist: false,
      chaoticCards: false,
    });
    room.dispose();
  });

  it('plays the round with the room rules and logs them at the start', () => {
    const log = vi.fn();
    const room = stackingRoom(log);
    room.start('p1');
    expect(room.game!.stacking).toBe(true);
    expect(log).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'start',
        rules: { stacking: true, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
      }),
    );
    room.dispose();
  });

  it('logs how many cards were drawn from a stack, without a false empty deck', () => {
    const log = vi.fn();
    const room = stackingRoom(log);
    room.start('p1');
    const plus2 = card('draw2', 'red');
    room.game = makeState({ stacking: true, hands: [[plus2, red(9)], [red(3)], [red(4)], [red(6)]], turn: 0, color: 'red' });
    room.move('p1', { type: 'play', cardId: plus2.id });
    expect(room.game.pendingDraw).toBe(2);
    room.game = { ...room.game, turn: 0, pendingDraw: 4 };
    room.move('p1', { type: 'draw' });
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ type: 'move', move: 'draw', count: 4 }));
    expect(log).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'deckEmpty' }));
    room.dispose();
  });
});

function drawingRoom(log?: RoomOptions['log']): Room {
  const room = new Room('ABCD', {
    ...opts,
    rules: { stacking: false, drawUntilMatch: true, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
    log,
  });
  room.join('p1', 'Ana');
  room.start('p1');
  const match = card('number', 'red', 9);
  room.game = makeState({
    drawUntilMatch: true,
    turn: 0,
    hands: [[card('number', 'blue', 1), card('number', 'yellow', 2)], [red(3)], [red(4)], [red(6)]],
    drawPile: [match, card('skip', 'blue'), card('number', 'yellow', 7)],
  });
  return room;
}

describe('draw until you match', () => {
  it('offers the matching card and logs every card drawn on the way', () => {
    const log = vi.fn();
    const room = drawingRoom(log);
    const match = room.game!.drawPile[0];
    room.move('p1', { type: 'draw' });
    expect(room.viewFor('p1').game!.drawnCardId).toBe(match.id);
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ type: 'move', move: 'draw', count: 3 }));
    expect(log).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'deckEmpty' }));
    room.dispose();
  });

  it('hides the drawn card from a player a bot is playing for', () => {
    const room = drawingRoom();
    room.move('p1', { type: 'draw' });
    room.seats[0].takenOver = true;
    expect(room.viewFor('p1').game!.drawnCardId).toBeNull();
    room.dispose();
  });
});

function jumpInRoom(ids: string[], botRoll?: number): Room {
  let started = false;
  const rng = () => (started && botRoll !== undefined ? botRoll : Math.random());
  const room = new Room('ABCD', {
    ...opts,
    rules: { stacking: false, drawUntilMatch: false, jumpIn: true, challenge: false, swapTwist: false, chaoticCards: false },
    rng,
  });
  ids.forEach((id, i) => room.join(id, NAMES[i]));
  room.start('p1');
  started = true;
  return room;
}

const blue2 = () => card('number', 'blue', 2);

describe('jump in', () => {
  it('gives a player with the identical card a short window to jump in', () => {
    const room = jumpInRoom(['p1', 'p2', 'p3', 'p4']);
    const [played, twin] = [blue2(), blue2()];
    room.game = makeState({ jumpIn: true, color: 'blue', hands: [[played, red(1)], [red(2)], [red(3)], [twin, red(4)]] });
    room.move('p1', { type: 'play', cardId: played.id });
    expect(room.viewFor('p4')).toMatchObject({ jumpInMsLeft: JUMP_IN_MS, game: { jumpIn: [twin.id] } });
    expect(room.viewFor('p3')).toMatchObject({ jumpInMsLeft: null, game: { jumpIn: [] } });
    vi.advanceTimersByTime(JUMP_IN_MS - 1);
    expect(room.move('p4', { type: 'jumpIn', cardId: twin.id })).toEqual({ ok: true });
    expect(room.game!.turn).toBe(0);
    room.dispose();
  });

  it('refuses a jump in once the window has passed', () => {
    const room = jumpInRoom(['p1', 'p2', 'p3', 'p4']);
    const [played, twin] = [blue2(), blue2()];
    room.game = makeState({ jumpIn: true, color: 'blue', hands: [[played, red(1)], [red(2)], [red(3)], [twin, red(4)]] });
    room.move('p1', { type: 'play', cardId: played.id });
    vi.advanceTimersByTime(JUMP_IN_MS + 1);
    expect(room.viewFor('p4')).toMatchObject({ jumpInMsLeft: null, game: { jumpIn: [] } });
    expect(room.move('p4', { type: 'jumpIn', cardId: twin.id })).toEqual({ ok: false, error: 'Too late to jump in' });
    room.dispose();
  });

  it('lets bots jump in within the window', () => {
    const room = jumpInRoom(['p1'], 0);
    const [played, twin] = [blue2(), blue2()];
    room.game = makeState({ jumpIn: true, color: 'blue', hands: [[played, red(1), red(5)], [red(2)], [twin, red(3)], [red(4)]] });
    room.move('p1', { type: 'play', cardId: played.id });
    vi.advanceTimersByTime(900);
    expect(room.game!.lastAction).toEqual({ seat: 2, move: 'play', card: twin });
    expect(room.game!.turn).toBe(3);
    room.dispose();
  });

  it('flags jump ins in the play log', () => {
    const log = vi.fn();
    opts.log = log;
    const room = jumpInRoom(['p1', 'p2', 'p3', 'p4']);
    const [played, twin] = [blue2(), blue2()];
    room.game = makeState({ jumpIn: true, color: 'blue', hands: [[played, red(1)], [red(2)], [red(3)], [twin, red(4)]] });
    room.move('p1', { type: 'play', cardId: played.id });
    room.move('p4', { type: 'jumpIn', cardId: twin.id });
    const moves = log.mock.calls.map(([event]) => event).filter(event => event.type === 'move');
    expect(moves.at(-2)).not.toHaveProperty('jumpIn');
    expect(moves.at(-1)).toMatchObject({ move: 'play', jumpIn: true, name: 'Dee' });
    room.dispose();
  });

  it('lets bots miss the jump some of the time', () => {
    const room = jumpInRoom(['p1'], 0.7);
    const [played, twin] = [blue2(), blue2()];
    room.game = makeState({ jumpIn: true, color: 'blue', hands: [[played, red(1)], [red(2)], [twin, red(3)], [red(4)]] });
    room.move('p1', { type: 'play', cardId: played.id });
    vi.advanceTimersByTime(JUMP_IN_MS);
    expect(room.game!.hands[2]).toContainEqual(twin);
    room.dispose();
  });

  it('makes the victim of a +2 draw on their own after a while', () => {
    const room = jumpInRoom(['p1', 'p2', 'p3', 'p4']);
    const plus2 = card('draw2', 'blue');
    room.game = makeState({ jumpIn: true, color: 'blue', hands: [[plus2, red(1), red(5)], [red(2)], [red(3)], [red(4)]] });
    room.move('p1', { type: 'play', cardId: plus2.id });
    vi.advanceTimersByTime(FORCED_DRAW_MS - 1);
    expect(room.game!.hands[1]).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(room.game!.hands[1]).toHaveLength(3);
    expect(room.game!.turn).toBe(2);
    room.dispose();
  });
});

describe('a stacked draw the victim cannot answer', () => {
  it('is drawn on their own after a while', () => {
    const room = new Room('ABCD', {
      ...opts,
      rules: { stacking: true, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
    });
    ['p1', 'p2', 'p3', 'p4'].forEach((id, i) => room.join(id, NAMES[i]));
    room.start('p1');
    const plus2 = card('draw2', 'blue');
    room.game = makeState({ stacking: true, color: 'blue', hands: [[plus2, red(1), red(5)], [red(2)], [red(3)], [red(4)]] });
    room.move('p1', { type: 'play', cardId: plus2.id });
    vi.advanceTimersByTime(FORCED_DRAW_MS);
    expect(room.game!.hands[1]).toHaveLength(3);
    room.dispose();
  });

  it('waits for a victim who can stack', () => {
    const room = new Room('ABCD', {
      ...opts,
      rules: { stacking: true, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
    });
    ['p1', 'p2', 'p3', 'p4'].forEach((id, i) => room.join(id, NAMES[i]));
    room.start('p1');
    const plus2 = card('draw2', 'blue');
    room.game = makeState({
      stacking: true,
      color: 'blue',
      hands: [[plus2, red(1), red(5)], [card('draw2', 'red'), red(2)], [red(3)], [red(4)]],
    });
    room.move('p1', { type: 'play', cardId: plus2.id });
    vi.advanceTimersByTime(5000);
    expect(room.game!.pendingDraw).toBe(2);
    room.dispose();
  });
});

it('plays a whole round with jump in and stacking on', () => {
  const room = new Room('ABCD', {
    ...opts,
    rules: { stacking: true, drawUntilMatch: false, jumpIn: true, challenge: false, swapTwist: false, chaoticCards: false },
  });
  room.join('p1', 'Ana');
  room.start('p1', 3);
  playUntilFinished(room);
  expect(room.phase).toBe('finished');
  room.dispose();
});

describe('challenge', () => {
  const challengeRules = { stacking: false, drawUntilMatch: false, jumpIn: false, challenge: true, swapTwist: false, chaoticCards: false };

  it('gives the victim of a +4 their whole turn to challenge', () => {
    const room = new Room('ABCD', { ...opts, rules: challengeRules });
    ['p1', 'p2', 'p3', 'p4'].forEach((id, i) => room.join(id, NAMES[i]));
    room.start('p1');
    const wild4 = card('wild4', null);
    room.game = makeState({ challenge: true, hands: [[wild4, red(1), red(5)], [red(2)], [red(3)], [red(4)]] });
    room.move('p1', { type: 'play', cardId: wild4.id, chosenColor: 'blue' });
    vi.advanceTimersByTime(5000);
    expect(room.game!.pendingDraw).toBe(4);
    expect(room.move('p2', { type: 'challenge' })).toEqual({ ok: true });
    expect(room.game!.hands[0]).toHaveLength(6);
    room.dispose();
  });

  it('lets a bot challenge on its turn', () => {
    let started = false;
    const room = new Room('ABCD', { ...opts, rules: challengeRules, rng: () => (started ? 0 : Math.random()) });
    room.join('p1', 'Ana');
    room.start('p1', 3);
    started = true;
    const wild4 = card('wild4', null);
    room.game = makeState({ challenge: true, hands: [[wild4, red(1), red(5)], [red(2)], [red(3)], [red(4)]] });
    room.move('p1', { type: 'play', cardId: wild4.id, chosenColor: 'blue' });
    vi.advanceTimersByTime(5000);
    expect(room.game!.hands[0]).toHaveLength(6);
    expect(room.game!.hands[1]).toHaveLength(1);
    room.dispose();
  });

  it('plays a whole round with every rule on', () => {
    const room = new Room('ABCD', {
      ...opts,
      rng: mulberry32(1),
      rules: { stacking: true, drawUntilMatch: true, jumpIn: true, challenge: true, swapTwist: true, chaoticCards: true },
    });
    room.join('p1', 'Ana');
    room.start('p1', 3);
    playUntilFinished(room);
    expect(room.phase).toBe('finished');
    room.dispose();
  });
});

it('logs who leaves or comes back in the middle of a round', () => {
  const log = vi.fn();
  opts.log = log;
  const room = humanRoom(['p1', 'p2']);
  room.start('p1');
  room.disconnect('p2', true);
  room.join('p2', 'Bea');
  room.disconnect('p2');
  const events = log.mock.calls.map(([event]) => event).filter(event => event.type === 'leave' || event.type === 'rejoin');
  expect(events).toEqual([
    { type: 'leave', seat: 1, name: 'Bea', quit: true },
    { type: 'rejoin', seat: 1, name: 'Bea' },
    { type: 'leave', seat: 1, name: 'Bea', quit: false },
  ]);
  room.dispose();
});

it('counts a player a bot took over as still in the match', () => {
  const room = humanRoom(['p1', 'p2']);
  room.start('p1');
  room.seats[1].takenOver = true;
  room.disconnect('p1', true);
  expect(room.everyHumanQuit()).toBe(false);
  room.disconnect('p2', true);
  expect(room.everyHumanQuit()).toBe(true);
  room.dispose();
});

it('gives the lobby host their role back after a reload, but not after they leave', () => {
  const room = new Room('ABCD', opts);
  room.join('p1', 'Ana');
  room.join('p2', 'Bea');
  room.disconnect('p1');
  room.join('p1', 'Ana');
  expect(room.viewFor('p1').hostSeat).toBe(1);
  room.disconnect('p1', true);
  room.join('p1', 'Ana');
  expect(room.viewFor('p2').hostSeat).toBe(0);
});

it('tells two players with the same name apart', () => {
  const room = humanRoom([]);
  room.join('p1', 'Ana');
  room.join('p2', 'Ana');
  room.join('p3', 'Ana');
  expect(room.seats.map(s => s.name)).toEqual(['Ana', 'Ana 2', 'Ana 3']);
});

const restored = (from: Room) => {
  const room = new Room('SOLO', { ...opts, solo: true });
  room.restore(JSON.parse(JSON.stringify(from.snapshot())));
  return room;
};
const savedSoloGame = () => {
  const room = new Room('SOLO', { ...opts, solo: true });
  room.join('p1', 'Ana');
  room.start('p1', 3);
  return room;
};

describe('a restored game', () => {
  it('has the same hands and lets the bot whose turn it is play', () => {
    const saved = savedSoloGame();
    expect(saved.game!.turn).toBe(1);
    const room = restored(saved);
    saved.dispose();
    expect(room.viewFor('p1')).toEqual(saved.viewFor('p1'));
    vi.advanceTimersByTime(10_000);
    expect(room.game!.turnCount).toBeGreaterThan(0);
  });

  it('keeps a finished round on screen and can deal the next one', () => {
    const saved = savedSoloGame();
    saved.game!.winner = 2;
    const room = restored(saved);
    saved.dispose();
    expect(room.phase).toBe('finished');
    expect(room.start('p1')).toEqual({ ok: true });
    expect(room.game!.winner).toBeNull();
  });
});

import type { Card, Move } from '@lastcard/shared';
import { createDeck } from './deck';
import { applyMove, legalMoves, topCard, type GameState, type MoveResult } from './game';
import { card, makeState, mulberry32 } from './testUtils';

function ok(r: MoveResult): GameState {
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const filler = () => card('number', 'yellow', 9);
const fillers = (n: number) => Array.from({ length: n }, filler);
const play = (s: GameState, seat: number, c: Card, rng = mulberry32(7)) => ok(applyMove(s, seat, { type: 'play', cardId: c.id }, rng));
const move = (s: GameState, seat: number, m: Move) => ok(applyMove(s, seat, m, mulberry32(7)));
const sizes = (s: GameState) => s.hands.map(h => h.length);
const count = (deck: Card[], kind: Card['kind']) => deck.filter(c => c.kind === kind).length;
const armed = (overrides: Partial<GameState> = {}) =>
  makeState({ traps: [card('trap', null)], hands: [fillers(3), fillers(3), fillers(3), fillers(3)], ...overrides });
const blastWithTwoCards = (roll: number) => {
  const tnt = card('tnt', null);
  return play(makeState({ hands: [[tnt, filler()], fillers(2), fillers(2), fillers(2)] }), 0, tnt, () => roll);
};

describe('the deck', () => {
  it('holds two TNTs and two traps with the rule on', () => {
    const deck = createDeck(false, true);
    expect(count(deck, 'tnt')).toBe(2);
    expect(count(deck, 'trap')).toBe(2);
    expect(new Set(deck.map(c => c.id)).size).toBe(deck.length);
  });

  it('leaves them out with the rule off', () => {
    expect(count(createDeck(), 'tnt') + count(createDeck(), 'trap')).toBe(0);
  });
});

describe.each(['tnt', 'trap'] as const)('a %s card', kind => {
  it('plays on any card with no colour to pick', () => {
    const chaos = card(kind, null);
    const s = makeState({
      discard: [card('skip', 'green')],
      color: 'green',
      hands: [[chaos, filler()], [filler()], [filler()], [filler()]],
    });
    expect(legalMoves(s, 0).filter(m => m.type === 'play')).toEqual([{ type: 'play', cardId: chaos.id }]);
  });

  it('leaves the colour and the top card as they were and goes back into the draw pile', () => {
    const chaos = card(kind, null);
    const before = makeState({ hands: [[chaos, filler()], [filler()], [filler()], [filler()]] });
    const s = play(before, 0, chaos);
    expect(s.color).toBe('red');
    expect(topCard(s)).toEqual(topCard(before));
    expect(s.discard).toHaveLength(1);
    expect([...s.drawPile, ...s.traps]).toContainEqual(chaos);
    expect(s.turn).toBe(1);
    expect(s.lastAction).toMatchObject({ seat: 0, move: 'play', card: chaos });
  });

  it('wins the round when it is the last card, with nothing set off', () => {
    const chaos = card(kind, null);
    const s = play(makeState({ hands: [[chaos], fillers(3), fillers(3), fillers(3)] }), 0, chaos);
    expect(s.winner).toBe(0);
    expect(sizes(s)).toEqual([0, 3, 3, 3]);
    expect(s.traps).toHaveLength(0);
  });

  it('cannot be played while a +2 waits to be drawn', () => {
    const chaos = card(kind, null);
    const s = makeState({
      stacking: true,
      pendingDraw: 2,
      discard: [card('draw2', 'red')],
      hands: [[chaos, filler()], [filler()], [filler()], [filler()]],
    });
    expect(legalMoves(s, 0).filter(m => m.type === 'play')).toEqual([]);
  });

  it('cannot be jumped in on and leaves nothing to jump in on', () => {
    const chaos = card(kind, null);
    const s = play(
      makeState({ jumpIn: true, hands: [[chaos, filler()], [card(kind, null)], [card('number', 'red', 5)], [filler()]] }),
      0,
      chaos,
    );
    expect(s.jumpable).toBe(false);
    expect(legalMoves(s, 2).some(m => m.type === 'jumpIn')).toBe(false);
  });
});

describe('tnt', () => {
  it('deals every player, the one who played it too, between 0 and 2 cards', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const tnt = card('tnt', null);
      const drawPile = Array.from({ length: 40 }, filler);
      const s = play(makeState({ drawPile, hands: [[tnt, filler()], fillers(2), fillers(2), fillers(2)] }), 0, tnt, mulberry32(seed));
      const blast = s.lastAction!.blast!;
      expect(blast).toHaveLength(4);
      blast.forEach(n => expect(n).toBeGreaterThanOrEqual(0));
      blast.forEach(n => expect(n).toBeLessThanOrEqual(2));
      expect(sizes(s)).toEqual([1 + blast[0], 2 + blast[1], 2 + blast[2], 2 + blast[3]]);
    }
  });

  it('deals different amounts to different players', () => {
    const tnt = card('tnt', null);
    const s = play(
      makeState({ drawPile: Array.from({ length: 40 }, filler), hands: [[tnt, filler()], fillers(2), fillers(2), fillers(2)] }),
      0,
      tnt,
      mulberry32(3),
    );
    expect(new Set(s.lastAction!.blast).size).toBeGreaterThan(1);
  });

  it('leaves its player catchable only when the blast gives them nothing', () => {
    expect(blastWithTwoCards(0).catchable).toEqual([0]);
    expect(blastWithTwoCards(0.5).catchable).toEqual([]);
  });

  it('goes back into the draw pile only after the blast is dealt', () => {
    const tnt = card('tnt', null);
    const s = play(makeState({ drawPile: fillers(7), hands: [[tnt, filler()], fillers(2), fillers(2), fillers(2)] }), 0, tnt, () => 0.99);
    expect(s.lastAction!.blast).toEqual([2, 2, 2, 1]);
    expect(s.drawPile).toEqual([tnt]);
  });

  it('removes the waiting traps without setting them off', () => {
    const tnt = card('tnt', null);
    const traps = [card('trap', null), card('trap', null)];
    const s = play(makeState({ traps, hands: [[tnt, filler()], fillers(2), fillers(2), fillers(2)] }), 0, tnt, () => 0.5);
    expect(s.traps).toEqual([]);
    expect(s.drawPile).toEqual(expect.arrayContaining(traps));
    expect(s.lastAction!.sprung).toBeUndefined();
  });
});

describe('trap', () => {
  it('waits on the draw pile for whoever draws next', () => {
    const trap = card('trap', null);
    const s = play(makeState({ hands: [[trap, filler()], fillers(2), fillers(2), fillers(2)] }), 0, trap);
    expect(s.traps).toHaveLength(1);
    expect(sizes(s)).toEqual([1, 2, 2, 2]);
  });

  it('gives 2 extra cards on an ordinary draw and is gone after', () => {
    const s = move(armed(), 0, { type: 'draw' });
    expect(sizes(s)).toEqual([6, 3, 3, 3]);
    expect(s.traps).toHaveLength(0);
    expect(s.lastAction).toMatchObject({ seat: 0, move: 'draw', count: 3, sprung: 0 });
  });

  it('catches the player who set it', () => {
    const trap = card('trap', null);
    const set = play(
      makeState({ turn: 0, hands: [[trap, filler(), filler()], [card('reverse', 'red'), filler()], fillers(2), fillers(2)] }),
      0,
      trap,
    );
    const back = move(set, 1, { type: 'play', cardId: set.hands[1][0].id });
    const s = move(back, 0, { type: 'draw' });
    expect(s.lastAction).toMatchObject({ seat: 0, move: 'draw', sprung: 0 });
    expect(s.hands[0]).toHaveLength(2 + 1 + 2);
  });

  it('never offers one of its 2 cards as the drawn card to play', () => {
    const drawPile = [card('number', 'red', 1), card('number', 'red', 7), card('number', 'blue', 2)];
    const s = move(armed({ drawPile }), 0, { type: 'draw' });
    expect(s.hands[0].slice(3).map(c => c.value)).toEqual([2, 7, 1]);
    expect(s.drawnCardId).toBeNull();
    expect(s.turn).toBe(1);
  });

  it('adds 2 once to a draw until a match, after the cards drawn', () => {
    const match = card('number', 'red', 4);
    const drawPile = [card('number', 'red', 9), card('number', 'red', 8), match, card('number', 'blue', 2), card('number', 'blue', 1)];
    const s = move(armed({ drawUntilMatch: true, drawPile }), 0, { type: 'draw' });
    expect(s.hands[0].slice(3, 6).map(c => c.value)).toEqual([1, 2, 4]);
    expect(s.hands[0].slice(6).map(c => c.value)).toEqual([8, 9]);
    expect(s.drawnCardId).toBe(match.id);
    expect(s.lastAction).toMatchObject({ count: 5, sprung: 0 });
  });

  it('adds 2 to a +2 waiting to be drawn', () => {
    const s = move(armed({ stacking: true, pendingDraw: 4, discard: [card('draw2', 'red')] }), 0, { type: 'draw' });
    expect(s.hands[0]).toHaveLength(3 + 4 + 2);
    expect(s.lastAction).toMatchObject({ move: 'draw', count: 6, sprung: 0 });
  });

  it('adds 2 to a +2 drawn straight away', () => {
    const plus2 = card('draw2', 'red');
    const s = play(armed({ hands: [[plus2, filler()], fillers(3), fillers(3), fillers(3)] }), 0, plus2);
    expect(sizes(s)).toEqual([1, 3 + 2 + 2, 3, 3]);
    expect(s.lastAction).toMatchObject({ move: 'play', sprung: 1 });
  });

  it('adds 2 to a catch', () => {
    const s = move(armed({ catchable: [2] }), 0, { type: 'catch' });
    expect(sizes(s)).toEqual([3, 3, 3 + 2 + 2, 3]);
    expect(s.lastAction).toMatchObject({ move: 'catch', target: 2, sprung: 2, count: 4 });
  });

  it('adds 2 to the loser of a challenge', () => {
    const s = move(
      armed({ challenge: true, pendingDraw: 4, discard: [card('wild4', null)], challengeable: { seat: 3, bluff: false } }),
      0,
      {
        type: 'challenge',
      },
    );
    expect(s.hands[0]).toHaveLength(3 + 4 + 2 + 2);
    expect(s.lastAction).toMatchObject({ move: 'challenge', count: 8, sprung: 0 });
  });

  it('stays out of the draw pile while set and goes back into it once sprung', () => {
    const trap = card('trap', null);
    const set = play(makeState({ hands: [[trap, filler()], fillers(2), fillers(2), fillers(2)] }), 0, trap);
    expect(set.drawPile).not.toContainEqual(trap);
    expect(set.traps).toEqual([trap]);
    const sprung = move(set, 1, { type: 'draw' });
    expect(sprung.traps).toEqual([]);
    expect(sprung.drawPile).toContainEqual(trap);
  });

  it('with two set, catches two different draws', () => {
    const first = move(armed({ traps: [card('trap', null), card('trap', null)], discard: [card('skip', 'green')], color: 'green' }), 0, {
      type: 'draw',
    });
    expect(first.traps).toHaveLength(1);
    const second = move(first, 1, { type: 'draw' });
    expect(second.traps).toHaveLength(0);
    expect(sizes(second)).toEqual([6, 6, 3, 3]);
  });
});

describe('a wild +4 challenge', () => {
  it('does not count a chaotic card as a card that could have been played', () => {
    const wild4 = card('wild4', null);
    const s = ok(
      applyMove(makeState({ challenge: true, hands: [[wild4, card('tnt', null), filler()], [filler()], [filler()], [filler()]] }), 0, {
        type: 'play',
        cardId: wild4.id,
        chosenColor: 'blue',
      }),
    );
    expect(s.challengeable).toEqual({ seat: 0, bluff: false });
  });
});

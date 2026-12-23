import { chooseMove } from './bot';
import { applyMove, createGame } from './engine/game';
import { card, makeState, mulberry32 } from './engine/testUtils';
import { gameViewFor } from './engine/view';

const twoCards = () => makeState({ hands: [[card('number', 'red', 1), card('number', 'blue', 2)], [], [], []] });

it('bot calls last card before playing', () => {
  expect(chooseMove(gameViewFor(twoCards(), 0), () => 0)).toEqual({ type: 'callLast' });
});

it('bot sometimes forgets to call last card', () => {
  expect(chooseMove(gameViewFor(twoCards(), 0), () => 0.9)).toMatchObject({ type: 'play' });
});

it('bot prefers a matching color over a wild', () => {
  const red2 = card('number', 'red', 2);
  const s = makeState({ hands: [[card('wild', null), red2, card('number', 'green', 4)], [], [], []] });
  expect(chooseMove(gameViewFor(s, 0))).toEqual({ type: 'play', cardId: red2.id });
});

it('bot picks the color it holds most for a wild', () => {
  const wild = card('wild', null);
  const s = makeState({ hands: [[wild, card('number', 'blue', 1), card('number', 'blue', 2), card('number', 'green', 3)], [], [], []] });
  expect(chooseMove(gameViewFor(s, 0))).toEqual({ type: 'play', cardId: wild.id, chosenColor: 'blue' });
});

it('bot draws when nothing is playable', () => {
  const s = makeState({ hands: [[card('number', 'blue', 1), card('number', 'green', 2), card('number', 'blue', 3)], [], [], []] });
  expect(chooseMove(gameViewFor(s, 0))).toEqual({ type: 'draw' });
});

it('bot stacks a +2 on a +2 when it can', () => {
  const blue2 = card('draw2', 'blue');
  const s = makeState({
    stacking: true,
    pendingDraw: 2,
    discard: [card('draw2', 'red')],
    hands: [[card('number', 'red', 1), card('number', 'green', 4), blue2], [], [], []],
  });
  expect(chooseMove(gameViewFor(s, 0))).toEqual({ type: 'play', cardId: blue2.id });
});

it('bot draws the whole stack when it cannot add to it', () => {
  const s = makeState({ stacking: true, pendingDraw: 4, discard: [card('draw2', 'red')], hands: [[card('number', 'red', 1)], [], [], []] });
  expect(chooseMove(gameViewFor(s, 0))).toEqual({ type: 'draw' });
});

it('bots always choose legal moves and every game ends', () => {
  for (let g = 0; g < 200; g++) {
    const rng = mulberry32(g);
    let s = createGame(4 + (g % 3), rng, {
      stacking: g % 2 === 0,
      drawUntilMatch: false,
      jumpIn: false,
      challenge: false,
      swapTwist: false,
      chaoticCards: false,
    });
    for (let i = 0; i < 3000 && s.winner === null; i++) {
      const r = applyMove(s, s.turn, chooseMove(gameViewFor(s, s.turn), rng), rng);
      if (!r.ok) throw new Error(`game ${g}: ${r.error}`);
      s = r.state;
      expect(s.hands.flat().length + s.drawPile.length + s.discard.length).toBe(108);
    }
    expect(s.winner).not.toBeNull();
  }
});

it('bots finish every game when drawing until they match', () => {
  for (let g = 0; g < 50; g++) {
    const rng = mulberry32(g);
    let s = createGame(4 + (g % 3), rng, {
      stacking: false,
      drawUntilMatch: true,
      jumpIn: false,
      challenge: false,
      swapTwist: false,
      chaoticCards: false,
    });
    for (let i = 0; i < 3000 && s.winner === null; i++) {
      const r = applyMove(s, s.turn, chooseMove(gameViewFor(s, s.turn), rng), rng);
      if (!r.ok) throw new Error(`game ${g}: ${r.error}`);
      s = r.state;
      expect(s.hands.flat().length + s.drawPile.length + s.discard.length).toBe(108);
    }
    expect(s.winner).not.toBeNull();
  }
});

describe('bluffing a +4 when challenges are on', () => {
  const wild4 = card('wild4', null);
  const red2 = card('number', 'red', 2);
  const view = () => gameViewFor(makeState({ hands: [[wild4, red2, card('number', 'green', 4)], [], [], []] }), 0);

  it('plays the +4 half the time though it holds a matching card', () =>
    expect(chooseMove(view(), () => 0.4, true)).toMatchObject({ type: 'play', cardId: wild4.id }));

  it('plays the matching card the other half', () =>
    expect(chooseMove(view(), () => 0.6, true)).toEqual({ type: 'play', cardId: red2.id }));

  it('never bluffs without the challenge rule', () => expect(chooseMove(view(), () => 0)).toEqual({ type: 'play', cardId: red2.id }));
});

it('bot swaps hands with whoever holds the fewest cards', () => {
  const swap = card('swap', 'red');
  const s = makeState({
    hands: [
      [swap, card('number', 'blue', 2)],
      [card('number', 'blue', 3), card('number', 'blue', 4)],
      [card('number', 'blue', 5)],
      [card('number', 'blue', 6), card('number', 'blue', 7), card('number', 'blue', 8)],
    ],
  });
  expect(chooseMove(gameViewFor(s, 0), () => 0.9)).toEqual({ type: 'play', cardId: swap.id, swapWith: 2 });
});

describe('a bot holding a chaotic card', () => {
  const trap = card('trap', null);
  const red2 = card('number', 'red', 2);

  it('plays it half the time, with no colour', () =>
    expect(chooseMove(gameViewFor(makeState({ hands: [[red2, trap, card('number', 'blue', 9)], [], [], []] }), 0), () => 0.4)).toEqual({
      type: 'play',
      cardId: trap.id,
    }));

  it('plays another card the other half', () =>
    expect(chooseMove(gameViewFor(makeState({ hands: [[red2, trap, card('number', 'blue', 9)], [], [], []] }), 0), () => 0.6)).toEqual({
      type: 'play',
      cardId: red2.id,
    }));

  it('plays it rather than draw when nothing else plays', () =>
    expect(
      chooseMove(
        gameViewFor(makeState({ hands: [[card('number', 'blue', 2), trap, card('number', 'blue', 9)], [], [], []] }), 0),
        () => 0.6,
      ),
    ).toEqual({
      type: 'play',
      cardId: trap.id,
    }));
});

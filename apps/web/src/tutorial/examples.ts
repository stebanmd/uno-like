import type { RoomView } from '@lastcard/shared';
import type { Tap } from './taps';
import { cardLabel } from '../cards/cardLabel';
import { card, makeRoom, num, sampleHand, yourTurn } from './fixtures';

const hand = sampleHand();
const opening = num('red', 5);
const skip = card('skip', 'red');
const drawTwo = card('draw2', 'red');
const reverse = card('reverse', 'red');
const justPlayed = num('red', 8);
const nothingToPlay = [num('blue', 2), num('green', 4), num('yellow', 7)];
const drawnGreen5 = num('green', 5);
const lastTwo = [num('red', 3), num('blue', 3)];

export const skipLandsOnYou = [
  makeRoom({ hand, top: opening, turn: 2, counts: [5, 6, 6, 6] }),
  makeRoom(yourTurn({ hand, top: skip, counts: [5, 6, 5, 6], lastAction: { seat: 2, move: 'play', card: skip } }), {
    turnEndsAt: 1,
    turnMsLeft: 15000,
    startMsLeft: null,
  }),
];

const threeCards = hand.slice(0, 3);

export const drawTwoOnYou = [
  makeRoom({ hand: threeCards, top: opening, turn: 3, counts: [3, 6, 6, 6] }),
  makeRoom({
    hand: [...threeCards, num('green', 1), num('blue', 2)],
    top: drawTwo,
    turn: 1,
    counts: [5, 6, 6, 5],
    lastAction: { seat: 3, move: 'play', card: drawTwo },
  }),
];

export const reverseByABot = [
  makeRoom({ hand, top: opening, turn: 2, counts: [5, 6, 6, 6] }),
  makeRoom({ hand, top: reverse, turn: 1, direction: -1, counts: [5, 6, 5, 6], lastAction: { seat: 2, move: 'play', card: reverse } }),
];

export const youCallLastCard = [
  makeRoom(yourTurn({ hand: lastTwo, top: opening, counts: [2, 6, 6, 6], canCallLast: true })),
  makeRoom(yourTurn({ hand: lastTwo, top: opening, counts: [2, 6, 6, 6], lastAction: { seat: 0, move: 'callLast' } })),
  makeRoom({
    hand: [lastTwo[1]],
    top: lastTwo[0],
    turn: 1,
    counts: [1, 6, 6, 6],
    lastAction: { seat: 0, move: 'play', card: lastTwo[0] },
  }),
];

export const youDrawAPlayableCard = [
  makeRoom({ hand: nothingToPlay, top: opening, turn: 0, playable: [], canDraw: true, counts: [3, 6, 6, 6] }),
  makeRoom({
    hand: [...nothingToPlay, drawnGreen5],
    top: opening,
    turn: 0,
    playable: [drawnGreen5.id],
    canPass: true,
    drawnCardId: drawnGreen5.id,
    counts: [4, 6, 6, 6],
    lastAction: { seat: 0, move: 'draw' },
  }),
];

export const botGetsCaught = [
  makeRoom({ hand, top: opening, turn: 2, counts: [5, 6, 2, 6] }),
  makeRoom({
    hand,
    top: justPlayed,
    turn: 3,
    counts: [5, 6, 1, 6],
    canCatch: true,
    lastAction: { seat: 2, move: 'play', card: justPlayed },
  }),
  makeRoom({ hand, top: justPlayed, turn: 3, counts: [5, 6, 3, 6], lastAction: { seat: 0, move: 'catch', target: 2 } }),
];

export const botGetsCaughtTaps: Tap[] = [{ step: 1, at: 2500, label: 'Catch' }];

const wild = card('wild', null);
const wildHand = [num('blue', 7), num('yellow', 9), wild];

export const youPlayAWild = [
  makeRoom(yourTurn({ hand: wildHand, top: opening, counts: [3, 6, 6, 6] })),
  makeRoom({
    hand: wildHand.slice(0, 2),
    top: wild,
    color: 'blue',
    turn: 1,
    counts: [2, 6, 6, 6],
    lastAction: { seat: 0, move: 'play', card: wild },
  }),
];

export const youPlayAWildTaps: Tap[] = [
  { step: 0, at: 1500, label: cardLabel(wild) },
  { step: 0, at: 3000, label: 'Blue', hover: true },
];

const playedBlue2 = num('blue', 2);
const twinBlue2 = num('blue', 2);
const jumpInHand = [twinBlue2, num('green', 4), num('yellow', 7)];

export const youJumpIn = [
  makeRoom({ hand: jumpInHand, top: num('blue', 5), color: 'blue', turn: 1, counts: [3, 6, 6, 6] }),
  makeRoom(
    {
      hand: jumpInHand,
      top: playedBlue2,
      color: 'blue',
      turn: 2,
      counts: [3, 5, 6, 6],
      jumpIn: [twinBlue2.id],
      lastAction: { seat: 1, move: 'play', card: playedBlue2 },
    },
    { jumpInMsLeft: 1500 },
  ),
  makeRoom({
    hand: jumpInHand.slice(1),
    top: twinBlue2,
    color: 'blue',
    turn: 1,
    counts: [2, 5, 6, 6],
    lastAction: { seat: 0, move: 'play', card: twinBlue2 },
  }),
];

export const youJumpInTaps: Tap[] = [{ step: 1, at: 900, label: `Jump in with ${cardLabel(twinBlue2)}` }];

const botWild4 = card('wild4', null);
export const youCatchABluff = [
  makeRoom({
    hand: nothingToPlay,
    top: botWild4,
    color: 'green',
    turn: 0,
    counts: [3, 6, 6, 5],
    pendingDraw: 4,
    canDraw: true,
    canChallenge: true,
    lastAction: { seat: 3, move: 'play', card: botWild4 },
  }),
  makeRoom({
    hand: nothingToPlay,
    top: botWild4,
    color: 'green',
    turn: 1,
    counts: [3, 6, 6, 9],
    lastAction: { seat: 0, move: 'challenge', target: 3, bluff: true, count: 4 },
  }),
];

export const youCatchABluffTaps: Tap[] = [{ step: 0, at: 900, label: 'Challenge' }];

const yourWild4 = card('wild4', null);
export const botChallengesYou = [
  makeRoom({
    hand: nothingToPlay,
    top: yourWild4,
    color: 'yellow',
    turn: 1,
    counts: [3, 6, 6, 6],
    pendingDraw: 4,
    lastAction: { seat: 0, move: 'play', card: yourWild4 },
  }),
  makeRoom({
    hand: nothingToPlay,
    top: yourWild4,
    color: 'yellow',
    turn: 2,
    counts: [3, 12, 6, 6],
    lastAction: { seat: 1, move: 'challenge', target: 0, bluff: false, count: 6 },
  }),
];

const redPlusTwo = card('draw2', 'red');
const yourPlusTwo = card('draw2', 'blue');
const stackHand = [yourPlusTwo, num('green', 4), num('yellow', 7)];
export const youStackAPlusTwo = [
  makeRoom(yourTurn({ hand: stackHand, top: redPlusTwo, pendingDraw: 2, playable: [yourPlusTwo.id], counts: [3, 6, 6, 6] })),
  makeRoom({
    hand: stackHand.slice(1),
    top: yourPlusTwo,
    color: 'blue',
    turn: 1,
    pendingDraw: 4,
    counts: [2, 6, 6, 6],
    lastAction: { seat: 0, move: 'play', card: yourPlusTwo },
  }),
  makeRoom({
    hand: stackHand.slice(1),
    top: yourPlusTwo,
    color: 'blue',
    turn: 2,
    counts: [2, 10, 6, 6],
    lastAction: { seat: 1, move: 'draw', count: 4 },
  }),
];

export const youStackAPlusTwoTaps: Tap[] = [{ step: 0, at: 1500, label: cardLabel(yourPlusTwo) }];

const drawnToMatch = [num('blue', 9), num('yellow', 1), num('red', 4)];
export const youDrawUntilYouMatch = [
  makeRoom({ hand: nothingToPlay, top: opening, turn: 0, playable: [], canDraw: true, counts: [3, 6, 6, 6] }),
  makeRoom({
    hand: [...nothingToPlay, ...drawnToMatch],
    top: opening,
    turn: 0,
    playable: [drawnToMatch[2].id],
    canDraw: true,
    drawnCardId: drawnToMatch[2].id,
    counts: [6, 6, 6, 6],
    lastAction: { seat: 0, move: 'draw', count: 3 },
  }),
];

const swap = card('swap', 'red');
const swapHand = [num('blue', 7), num('yellow', 9), swap];
const takenHand = [num('green', 2), num('red', 6)];
const twist = card('twist', 'red');
const twistedHand = [num('blue', 1), num('blue', 4), num('green', 8), num('yellow', 3), num('yellow', 5), num('red', 1)];
export const youSwapThenABotTwists = [
  makeRoom(yourTurn({ hand: swapHand, top: opening, counts: [3, 6, 2, 6] })),
  makeRoom({ hand: takenHand, top: swap, turn: 1, counts: [2, 6, 2, 6], lastAction: { seat: 0, move: 'play', card: swap, target: 2 } }),
  makeRoom({ hand: twistedHand, top: twist, turn: 2, counts: [6, 2, 5, 2], lastAction: { seat: 1, move: 'play', card: twist } }),
];

export const youSwapThenABotTwistsTaps: Tap[] = [
  { step: 0, at: 1500, label: cardLabel(swap) },
  { step: 0, at: 3000, label: 'Swap hands with Bot 2' },
];

const tnt = card('tnt', null);
const tntHand = [num('blue', 7), num('yellow', 9), tnt];
export const youSetOffATnt = [
  makeRoom(yourTurn({ hand: tntHand, top: opening, counts: [3, 6, 6, 6] })),
  makeRoom({
    hand: [...tntHand.slice(0, 2), num('green', 3), num('red', 1)],
    top: opening,
    turn: 1,
    counts: [4, 7, 6, 8],
    lastAction: { seat: 0, move: 'play', card: tnt, blast: [2, 1, 0, 2] },
  }),
];

export const youSetOffATntTaps: Tap[] = [{ step: 0, at: 1500, label: cardLabel(tnt) }];

const trap = card('trap', null);
const trapHand = [num('blue', 7), num('yellow', 9), trap];
export const youSetATrap = [
  makeRoom(yourTurn({ hand: trapHand, top: opening, counts: [3, 6, 6, 6] })),
  makeRoom({
    hand: trapHand.slice(0, 2),
    top: opening,
    turn: 1,
    traps: 1,
    counts: [2, 6, 6, 6],
    lastAction: { seat: 0, move: 'play', card: trap },
  }),
  makeRoom({
    hand: trapHand.slice(0, 2),
    top: opening,
    turn: 2,
    counts: [2, 9, 6, 6],
    lastAction: { seat: 1, move: 'draw', count: 3, sprung: 1 },
  }),
];

export const youSetATrapTaps: Tap[] = [{ step: 0, at: 1500, label: cardLabel(trap) }];

const paint = card('paint', null);
const paintHand = [num('blue', 7), num('yellow', 9), paint];
const greenAfterPaint = num('green', 2);
export const youSpillThePaint = [
  makeRoom(yourTurn({ hand: paintHand, top: opening, counts: [3, 6, 6, 6] })),
  makeRoom({
    hand: paintHand.slice(0, 2),
    top: opening,
    color: null,
    turn: 1,
    counts: [2, 6, 6, 6],
    lastAction: { seat: 0, move: 'play', card: paint },
  }),
  makeRoom({
    hand: paintHand.slice(0, 2),
    top: greenAfterPaint,
    color: 'green',
    turn: 2,
    counts: [2, 5, 6, 6],
    lastAction: { seat: 1, move: 'play', card: greenAfterPaint },
  }),
];

export const youSpillThePaintTaps: Tap[] = [{ step: 0, at: 1500, label: cardLabel(paint) }];

export const EXAMPLES = {
  stacking: { title: 'Stack +2 and +4', steps: youStackAPlusTwo, taps: youStackAPlusTwoTaps },
  drawUntilMatch: { title: 'Draw until you match', steps: youDrawUntilYouMatch },
  jumpIn: { title: 'Jump in', steps: youJumpIn, taps: youJumpInTaps },
  challenge: { title: 'Challenge', steps: youCatchABluff, taps: youCatchABluffTaps },
  swapTwist: { title: "Swap 'n Twist", steps: youSwapThenABotTwists, taps: youSwapThenABotTwistsTaps },
  tnt: { title: 'TNT', steps: youSetOffATnt, taps: youSetOffATntTaps },
  trap: { title: 'Trap', steps: youSetATrap, taps: youSetATrapTaps },
  paint: { title: 'Paint Bucket', steps: youSpillThePaint, taps: youSpillThePaintTaps },
  draw: { title: 'Drawing a card', steps: youDrawAPlayableCard },
  wild: { title: 'Wild', steps: youPlayAWild, taps: youPlayAWildTaps },
  skip: { title: 'Skip', steps: skipLandsOnYou },
  reverse: { title: 'Reverse', steps: reverseByABot },
  draw2: { title: '+2', steps: drawTwoOnYou },
  lastCard: { title: 'Last card', steps: youCallLastCard },
  catch: { title: 'Catch', steps: botGetsCaught, taps: botGetsCaughtTaps },
} satisfies Record<string, { title: string; steps: RoomView[]; taps?: Tap[] }>;

export type ExampleId = keyof typeof EXAMPLES;

export const isExampleId = (id: string | null): id is ExampleId => id !== null && Object.hasOwn(EXAMPLES, id);

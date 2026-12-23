import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { cardLabel } from '../cards/cardLabel';
import {
  botGetsCaught,
  botGetsCaughtTaps,
  drawTwoOnYou,
  youCallLastCard,
  youCatchABluff,
  youCatchABluffTaps,
  youDrawAPlayableCard,
  youJumpIn,
  youJumpInTaps,
  youPlayAWild,
  youPlayAWildTaps,
} from '../tutorial/examples';
import { card, makeRoom, num, sampleHand, yourTurn } from '../tutorial/fixtures';
import { Scenario } from '../tutorial/Scenario';
import type { Tap } from '../tutorial/taps';
import { isVisible, pressNext, shownShout, slow } from './helpers';

const meta = { title: 'Scenarios/Your actions', component: Scenario } satisfies Meta<typeof Scenario>;
export default meta;
type Story = StoryObj<typeof meta>;

const hand = sampleHand();
const opening = num('red', 5);
const nothingToPlay = [num('blue', 2), num('green', 4), num('yellow', 7)];
const stackingRules = { stacking: true, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false };

const winningCard = num('red', 2);
export const YouWin: Story = {
  name: 'You win',
  args: {
    steps: [
      makeRoom(yourTurn({ hand: [winningCard], top: opening, counts: [1, 6, 6, 6] })),
      makeRoom(
        { hand: [], top: winningCard, turn: 0, counts: [0, 6, 6, 6], winner: 0, lastAction: { seat: 0, move: 'play', card: winningCard } },
        { phase: 'finished' },
      ),
    ],
  },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    await expect(await within(canvasElement.ownerDocument.body).findByRole('heading', { name: 'You win!' }, slow)).toBeVisible();
  },
};

export const YouDrawACard: Story = {
  name: 'You draw a card to your hand',
  args: {
    steps: [
      makeRoom({ hand: nothingToPlay, top: opening, turn: 0, playable: [], canDraw: true, counts: [3, 6, 6, 6] }),
      makeRoom({
        hand: [...nothingToPlay, num('green', 1)],
        top: opening,
        turn: 1,
        counts: [4, 6, 6, 6],
        lastAction: { seat: 0, move: 'draw' },
      }),
    ],
    taps: [{ step: 0, at: 900, label: 'Draw a card' }],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByText('3 cards')).toBeVisible();
    await pressNext(canvasElement);
    await expect(await page.findByText('4 cards', {}, slow)).toBeVisible();
    await expect(await page.findByText("Bot 1's turn", {}, slow)).toBeVisible();
  },
};

export const YouDrawAPlayableCard: Story = {
  name: 'You draw a playable card',
  args: { steps: youDrawAPlayableCard },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    const page = within(canvasElement);
    await expect(page.queryByRole('button', { name: 'Play green 5' })).toBeNull();
    await expect(await page.findByRole('button', { name: 'Play green 5' }, slow)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Keep green 5' })).toBeVisible();
    await expect(within(page.getByTestId('hand')).getAllByRole('button')).toHaveLength(3);
  },
};

export const YouPlayAWild: Story = {
  name: 'You play wild card',
  args: { steps: youPlayAWild, taps: youPlayAWildTaps },
};

const wild4 = card('wild4', null);
const wild4Hand = [num('blue', 7), num('yellow', 9), wild4];
export const YouPlayWildFour: Story = {
  name: 'You play wild four card',
  args: {
    steps: [
      makeRoom(yourTurn({ hand: wild4Hand, top: opening, counts: [3, 6, 6, 6] })),
      makeRoom({
        hand: wild4Hand.slice(0, 2),
        top: wild4,
        color: 'blue',
        turn: 2,
        counts: [2, 10, 6, 6],
        lastAction: { seat: 0, move: 'play', card: wild4 },
      }),
    ],
    taps: [
      { step: 0, at: 1500, label: cardLabel(wild4) },
      { step: 0, at: 3000, label: 'Blue', hover: true },
    ],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await userEvent.click(page.getByRole('button', { name: cardLabel(wild4) }));
    await expect(page.getByRole('dialog', { name: 'Choose a color' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await pressNext(canvasElement);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '+4'))).toBe(true), slow);
    await expect(await page.findByRole('img', { name: '10 cards' }, slow)).toBeVisible();
    await expect(await page.findByText("Bot 2's turn", {}, slow)).toBeVisible();
  },
};

const skip = card('skip', 'red');
const skipHand = [num('blue', 7), skip, num('yellow', 9)];
export const YouPlaySkip: Story = {
  name: 'You play skip card',
  args: {
    steps: [
      makeRoom(yourTurn({ hand: skipHand, top: opening, counts: [3, 6, 6, 6] })),
      makeRoom({
        hand: [skipHand[0], skipHand[2]],
        top: skip,
        turn: 2,
        counts: [2, 6, 6, 6],
        lastAction: { seat: 0, move: 'play', card: skip },
      }),
    ],
    taps: [{ step: 0, at: 1500, label: cardLabel(skip) }],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await pressNext(canvasElement);
    await expect(await page.findByText('Bot 1 is skipped', {}, slow)).toBeVisible();
    await expect(await page.findByText("Bot 2's turn", {}, slow)).toBeVisible();
  },
};

const reverse = card('reverse', 'red');
const reverseHand = [num('blue', 7), reverse, num('yellow', 9)];
export const YouPlayReverse: Story = {
  name: 'You play reverse',
  args: {
    steps: [
      makeRoom(yourTurn({ hand: reverseHand, top: opening, counts: [3, 6, 6, 6] })),
      makeRoom({
        hand: [reverseHand[0], reverseHand[2]],
        top: reverse,
        direction: -1,
        turn: 3,
        counts: [2, 6, 6, 6],
        lastAction: { seat: 0, move: 'play', card: reverse },
      }),
    ],
    taps: [{ step: 0, at: 1500, label: cardLabel(reverse) }],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await pressNext(canvasElement);
    await waitFor(() => expect(page.getByTestId('direction')).toHaveAttribute('data-pulsing', 'true'));
    await expect(page.getByRole('img', { name: 'Play goes counter-clockwise' })).toBeVisible();
    await expect(await page.findByText("Bot 3's turn", {}, slow)).toBeVisible();
  },
};

export const YouDrawTwoCards: Story = {
  name: 'You draw two cards',
  args: { steps: drawTwoOnYou },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    const page = within(canvasElement);
    await expect(page.getByText("Bot 3's turn")).toBeVisible();
    await expect(await page.findByText('Your turn', {}, slow)).toBeVisible();
    await expect(isVisible(shownShout(canvasElement, '+2'))).toBe(false);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '+2'))).toBe(true), slow);
    await expect(page.getByText('3 cards')).toBeVisible();
    await expect(await page.findByText('5 cards', {}, slow)).toBeVisible();
    await expect(await page.findByText("Bot 1's turn", {}, slow)).toBeVisible();
  },
};

const botWild4 = card('wild4', null);
const threeCards = hand.slice(0, 3);
export const YouDrawFourCards: Story = {
  name: 'You draw four cards',
  args: {
    steps: [
      makeRoom({ hand: threeCards, top: opening, turn: 3, counts: [3, 6, 6, 6] }),
      makeRoom({
        hand: [...threeCards, num('green', 1), num('blue', 2), num('yellow', 3), num('red', 4)],
        top: botWild4,
        color: 'green',
        turn: 1,
        counts: [7, 6, 6, 5],
        lastAction: { seat: 3, move: 'play', card: botWild4 },
      }),
    ],
  },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    const page = within(canvasElement);
    await expect(isVisible(shownShout(canvasElement, '+4'))).toBe(false);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '+4'))).toBe(true), slow);
    await expect(page.getByText('3 cards')).toBeVisible();
    await expect(await page.findByText('7 cards', {}, slow)).toBeVisible();
    await expect(await page.findByText("Bot 1's turn", {}, slow)).toBeVisible();
  },
};

export const YouCallLastCard: Story = {
  name: 'You call last card',
  args: { steps: youCallLastCard },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByRole('button', { name: 'Last card' })).toBeVisible();
    await pressNext(canvasElement);
    await expect(page.queryByRole('button', { name: 'Last card' })).toBeNull();
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '1'))).toBe(true));
    await pressNext(canvasElement);
    await expect(await page.findByText('1 card', {}, slow)).toBeVisible();
    await expect(await page.findByText("Bot 1's turn", {}, slow)).toBeVisible();
  },
};

export const YouCallCatch: Story = {
  name: 'You call catch',
  args: { steps: botGetsCaught, taps: botGetsCaughtTaps },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.queryByRole('button', { name: 'Catch' })).toBeNull();
    await pressNext(canvasElement);
    await expect(await page.findByRole('button', { name: 'Catch' }, slow)).toBeVisible();
    await pressNext(canvasElement);
    await expect(page.queryByRole('button', { name: 'Catch' })).toBeNull();
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '!'))).toBe(true), slow);
    await expect(isVisible(shownShout(canvasElement, '+2'))).toBe(false);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '+2'))).toBe(true), slow);
    await expect(page.getByRole('img', { name: '1 card' })).toBeVisible();
    await expect(await page.findByRole('img', { name: '3 cards' }, slow)).toBeVisible();
  },
};

const honestWild4 = card('wild4', null);
const penaltyHand = [...nothingToPlay, num('red', 1), num('red', 2), num('red', 3), num('red', 4), num('red', 6), num('red', 8)];
const challengeTaps: Tap[] = [{ step: 0, at: 900, label: 'Challenge' }];
export const YouLoseAChallenge: Story = {
  name: 'You lose a challenge',
  args: {
    steps: [
      makeRoom({
        hand: nothingToPlay,
        top: honestWild4,
        color: 'green',
        turn: 0,
        counts: [3, 6, 6, 5],
        pendingDraw: 4,
        canDraw: true,
        canChallenge: true,
        lastAction: { seat: 3, move: 'play', card: honestWild4 },
      }),
      makeRoom({
        hand: penaltyHand,
        top: honestWild4,
        color: 'green',
        turn: 1,
        counts: [9, 6, 6, 5],
        lastAction: { seat: 0, move: 'challenge', target: 3, bluff: false, count: 6 },
      }),
    ],
    taps: challengeTaps,
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByRole('button', { name: 'Challenge' })).toBeVisible();
    await new Promise(tapLands => setTimeout(tapLands, 1300));
    await pressNext(canvasElement);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, 'challenge'))).toBe(true));
    const reaction = await page.findByTestId('challenge-reaction', {}, slow);
    await expect(reaction.dataset.reaction).toBe('bounce');
    await expect(await page.findByText('9 cards', {}, slow)).toBeVisible();
    await expect(await page.findByText("Bot 1's turn", {}, slow)).toBeVisible();
  },
};

export const YouWinAChallenge: Story = {
  name: 'You win a challenge',
  args: { steps: youCatchABluff, taps: youCatchABluffTaps },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByRole('button', { name: 'Challenge' })).toBeVisible();
    await new Promise(tapLands => setTimeout(tapLands, 1300));
    await pressNext(canvasElement);
    await expect(page.queryByRole('button', { name: 'Challenge' })).toBeNull();
    await waitFor(() => expect(isVisible(shownShout(canvasElement, 'challenge'))).toBe(true));
    const reaction = await page.findByTestId('challenge-reaction', {}, slow);
    await expect(reaction.dataset.reaction).toBe('shake');
    await expect(await page.findByText("Bot 1's turn", {}, slow)).toBeVisible();
  },
};

export const YouJumpIn: Story = {
  name: 'You jump in',
  args: { steps: youJumpIn, taps: youJumpInTaps },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    const page = within(canvasElement);
    await waitFor(() => expect(page.getByRole('button', { name: 'Jump in with blue 2' })).toBeVisible());
    await expect(within(page.getByTestId('hand')).getByRole('button', { name: 'blue 2' }).className).toMatch(/playable/);
    await new Promise(tapLands => setTimeout(tapLands, 1300));
    await pressNext(canvasElement);
    await waitFor(() => expect(page.queryByRole('button', { name: 'Jump in with blue 2' })).toBeNull());
    await expect(await page.findByText("Bot 1's turn", {}, slow)).toBeVisible();
  },
};

const redDrawTwo = card('draw2', 'red');
const blueDrawTwo = card('draw2', 'blue');
const stackHand = [num('red', 3), blueDrawTwo, num('green', 7)];
export const YouStackEight: Story = {
  name: 'You stack eight',
  args: {
    steps: [
      makeRoom(
        {
          hand: stackHand,
          top: redDrawTwo,
          turn: 0,
          pendingDraw: 6,
          playable: [blueDrawTwo.id],
          canDraw: true,
          counts: [3, 6, 6, 6],
          lastAction: { seat: 3, move: 'play', card: redDrawTwo },
        },
        { rules: stackingRules },
      ),
      makeRoom(
        {
          hand: [stackHand[0], stackHand[2]],
          top: blueDrawTwo,
          color: 'blue',
          turn: 1,
          pendingDraw: 8,
          counts: [2, 6, 6, 6],
          lastAction: { seat: 0, move: 'play', card: blueDrawTwo },
        },
        { rules: stackingRules },
      ),
    ],
    taps: [{ step: 0, at: 1200, label: cardLabel(blueDrawTwo) }],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByTestId('stack-total')).toHaveTextContent('+6');
    await pressNext(canvasElement);
    await waitFor(() => expect(page.getByTestId('stack-total')).toHaveTextContent('+8'), slow);
  },
};

const trappedHand = [...hand, num('green', 1), num('yellow', 4), card('reverse', 'blue')];
export const YouTriggerATrap: Story = {
  name: 'You trigger a trap',
  args: {
    steps: [
      makeRoom(yourTurn({ hand, top: opening, canDraw: true, traps: 1 })),
      makeRoom({
        hand: trappedHand,
        top: opening,
        turn: 1,
        counts: [8, 6, 6, 6],
        lastAction: { seat: 0, move: 'draw', count: 3, sprung: 0 },
      }),
    ],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByTestId('trap')).toBeVisible();
    await pressNext(canvasElement);
    await expect(page.getByText('You fell in the trap: drew 3 cards')).toBeVisible();
    await expect(await page.findByTestId('trap-shout', {}, slow)).toHaveTextContent('+2');
    await waitFor(() => expect(page.queryByTestId('trap')).toBeNull());
    await expect(await page.findByText('6 cards')).toBeVisible();
    await expect(await page.findByText('8 cards', {}, slow)).toBeVisible();
    await expect(await page.findByText("Bot 1's turn", {}, slow)).toBeVisible();
  },
};

export const TurnEndsWhileChoosingAColor: Story = {
  name: 'Turn ends while choosing a color',
  tags: ['!dev'],
  args: {
    steps: [
      makeRoom(yourTurn({ hand, top: opening }), { turnEndsAt: 1, turnMsLeft: 3000 }),
      makeRoom({ hand, top: opening, turn: 1, counts: [5, 6, 6, 6], lastAction: { seat: 0, move: 'draw' } }),
    ],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await userEvent.click(page.getByRole('button', { name: 'wild' }));
    await expect(page.getByRole('dialog', { name: 'Choose a color' })).toBeVisible();
    await new Promise(timeRunsOut => setTimeout(timeRunsOut, 2500));
    await pressNext(canvasElement);
    await waitFor(() => expect(page.queryByRole('dialog', { name: 'Choose a color' })).toBeNull());
  },
};

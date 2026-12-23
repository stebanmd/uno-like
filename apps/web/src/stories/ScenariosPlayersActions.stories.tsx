import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { botChallengesYou, reverseByABot, skipLandsOnYou } from '../tutorial/examples';
import { card, makeRoom, num, sampleHand } from '../tutorial/fixtures';
import { Scenario } from '../tutorial/Scenario';
import { isVisible, pressNext, shownShout, slow } from './helpers';

const meta = { title: 'Scenarios/Bots actions', component: Scenario } satisfies Meta<typeof Scenario>;
export default meta;
type Story = StoryObj<typeof meta>;

const hand = sampleHand();
const opening = num('red', 5);

const botWinningCard = num('red', 7);
export const BotWins: Story = {
  name: 'Bot wins',
  args: {
    steps: [
      makeRoom({ hand, top: opening, turn: 3, counts: [5, 6, 6, 1] }),
      makeRoom(
        {
          hand,
          top: botWinningCard,
          turn: 3,
          counts: [5, 6, 6, 0],
          winner: 3,
          lastAction: { seat: 3, move: 'play', card: botWinningCard },
        },
        { phase: 'finished' },
      ),
    ],
  },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    await expect(await within(canvasElement.ownerDocument.body).findByRole('heading', { name: 'Bot 3 wins' }, slow)).toBeVisible();
  },
};

export const BotSkips: Story = {
  name: 'Bot skips',
  args: { steps: skipLandsOnYou },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await pressNext(canvasElement);
    await expect(await page.findByText('Bot 3 is skipped', {}, slow)).toBeVisible();
    await expect(await page.findByText('Your turn', {}, slow)).toBeVisible();
    const timeRunning = canvasElement.querySelector('[class*="turnBar"] > div')!.getAnimations()[0].currentTime;
    await expect(Number(timeRunning)).toBeGreaterThan(800);
  },
};

const forgotten = num('blue', 4);
const justPlayed = num('red', 8);
export const BotCallsCatch: Story = {
  name: 'Bot calls catch',
  args: {
    steps: [
      makeRoom({
        hand: [forgotten],
        top: justPlayed,
        turn: 1,
        counts: [1, 6, 6, 6],
        canCallLast: true,
        lastAction: { seat: 0, move: 'play', card: justPlayed },
      }),
      makeRoom({
        hand: [forgotten, num('green', 2), num('yellow', 6)],
        top: justPlayed,
        turn: 1,
        counts: [3, 6, 6, 6],
        lastAction: { seat: 1, move: 'catch', target: 0 },
      }),
    ],
  },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    const page = within(canvasElement);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '!'))).toBe(true));
    await expect(isVisible(shownShout(canvasElement, '+2'))).toBe(false);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '+2'))).toBe(true), slow);
    await expect(page.getByText('1 card')).toBeVisible();
    await expect(await page.findByText('3 cards', {}, slow)).toBeVisible();
  },
};

const secondLast = num('red', 9);
export const BotCallsLastCard: Story = {
  name: 'Bot calls last card',
  args: {
    steps: [
      makeRoom({ hand, top: opening, turn: 2, counts: [5, 6, 2, 6] }),
      makeRoom({
        hand,
        top: secondLast,
        turn: 3,
        counts: [5, 6, 1, 6],
        canCatch: true,
        lastAction: { seat: 2, move: 'play', card: secondLast },
      }),
      makeRoom({ hand, top: secondLast, turn: 3, counts: [5, 6, 1, 6], lastAction: { seat: 2, move: 'callLast' } }),
    ],
  },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    await pressNext(canvasElement);
    await waitFor(() =>
      expect(
        within(canvasElement)
          .getAllByTestId('shout')
          .map(s => s.textContent),
      ).toContain('1'),
    );
  },
};

const drawFour = card('wild4', null);
export const BotPlaysWildFour: Story = {
  name: 'Bot plays wild four',
  args: {
    steps: [
      makeRoom({ hand, top: opening, turn: 1, counts: [5, 6, 6, 6] }),
      makeRoom({
        hand,
        top: drawFour,
        color: 'blue',
        turn: 3,
        counts: [5, 5, 10, 6],
        lastAction: { seat: 1, move: 'play', card: drawFour },
      }),
    ],
  },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    const page = within(canvasElement);
    await waitFor(() => expect(isVisible(page.getByTestId('color-reveal'))).toBe(true), slow);
    await expect(page.getByText("Bot 1's turn")).toBeVisible();
    await expect(await page.findByText("Bot 2's turn", {}, slow)).toBeVisible();
    await expect(isVisible(shownShout(canvasElement, '+4'))).toBe(false);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '+4'))).toBe(true), slow);
    await expect(page.queryByRole('img', { name: '10 cards' })).toBeNull();
    await expect(await page.findByRole('img', { name: '10 cards' }, slow)).toBeVisible();
    await expect(await page.findByText("Bot 3's turn", {}, slow)).toBeVisible();
  },
};

const drawTwo = card('draw2', 'red');
export const BotPlaysDrawTwo: Story = {
  name: 'Bot plays draw two',
  args: {
    steps: [
      makeRoom({ hand, top: opening, turn: 1, counts: [5, 6, 6, 6] }),
      makeRoom({ hand, top: drawTwo, turn: 3, counts: [5, 5, 8, 6], lastAction: { seat: 1, move: 'play', card: drawTwo } }),
    ],
  },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    const page = within(canvasElement);
    await expect(page.getByText("Bot 1's turn")).toBeVisible();
    await expect(await page.findByText("Bot 2's turn", {}, slow)).toBeVisible();
    await expect(isVisible(shownShout(canvasElement, '+2'))).toBe(false);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '+2'))).toBe(true), slow);
    await expect(page.queryByRole('img', { name: '8 cards' })).toBeNull();
    await expect(await page.findByRole('img', { name: '8 cards' }, slow)).toBeVisible();
    await expect(await page.findByText("Bot 3's turn", {}, slow)).toBeVisible();
  },
};

export const BotPlaysReverse: Story = {
  name: 'Bot plays reverse',
  args: { steps: reverseByABot },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    const page = within(canvasElement);
    await expect(page.getByText("Bot 2's turn")).toBeVisible();
    await waitFor(() => expect(page.getByTestId('direction')).toHaveAttribute('data-pulsing', 'true'));
    await expect(page.getByRole('img', { name: 'Play goes counter-clockwise' })).toBeVisible();
    await expect(await page.findByText("Bot 1's turn", {}, slow)).toBeVisible();
    await waitFor(() => expect(page.getByTestId('direction')).toHaveAttribute('data-pulsing', 'false'));
  },
};

const tnt = card('tnt', null);
const blastedHand = [...hand, num('green', 6), num('blue', 1)];
export const BotPlaysTnt: Story = {
  name: 'Bot plays TNT',
  args: {
    steps: [
      makeRoom({ hand, top: opening, turn: 1, counts: [5, 6, 6, 6] }),
      makeRoom({
        hand: blastedHand,
        top: opening,
        turn: 2,
        counts: [7, 6, 8, 6],
        lastAction: { seat: 1, move: 'play', card: tnt, blast: [2, 1, 2, 0] },
      }),
    ],
  },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    const page = within(canvasElement);
    await expect(page.getByText('Bot 1 set off a TNT: cards for everyone')).toBeVisible();
    await expect(page.getByRole('img', { name: 'Discard pile: red 5' })).toBeVisible();
    await expect(await page.findByTestId('blast', {}, slow)).toBeInTheDocument();
    await waitFor(() => expect(['+2', '+1'].every(mark => isVisible(shownShout(canvasElement, mark)))).toBe(true), slow);
    await expect(shownShout(canvasElement, '+0')).toBeNull();
    await expect(await page.findByText('7 cards', {}, slow)).toBeVisible();
    await expect(await page.findByRole('img', { name: '8 cards' }, slow)).toBeVisible();
    await expect(await page.findByText("Bot 2's turn", {}, slow)).toBeVisible();
  },
};

const trap = card('trap', null);
export const BotSetsATrap: Story = {
  name: 'Bot sets a trap',
  args: {
    steps: [
      makeRoom({ hand, top: opening, turn: 1, counts: [5, 6, 6, 6] }),
      makeRoom({ hand, top: opening, turn: 2, counts: [5, 5, 6, 6], traps: 1, lastAction: { seat: 1, move: 'play', card: trap } }),
    ],
  },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    const page = within(canvasElement);
    await expect(page.getByText('Bot 1 set a trap on the draw pile')).toBeVisible();
    await expect(page.queryByTestId('trap')).toBeNull();
    await expect(await page.findByTestId('trap', {}, slow)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Draw a card, a trap is set' })).toBeInTheDocument();
  },
};

export const BotTriggersATrap: Story = {
  name: 'Bot triggers a trap',
  args: {
    steps: [
      makeRoom({ hand, top: opening, turn: 1, counts: [5, 6, 6, 6], traps: 1 }),
      makeRoom({ hand, top: opening, turn: 2, counts: [5, 9, 6, 6], lastAction: { seat: 1, move: 'draw', count: 3, sprung: 1 } }),
    ],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByTestId('trap')).toBeVisible();
    await pressNext(canvasElement);
    await expect(page.getByText('Bot 1 fell in the trap: drew 3 cards')).toBeVisible();
    await expect(await page.findByTestId('trap-shout', {}, slow)).toHaveTextContent('+2');
    await expect(page.queryByTestId('trap')).toBeNull();
    await expect(await page.findByRole('img', { name: '9 cards' }, slow)).toBeVisible();
    await expect(await page.findByText("Bot 2's turn", {}, slow)).toBeVisible();
  },
};

const bucket = card('paint', null);
export const BotSpillsThePaint: Story = {
  name: 'Bot spills the paint',
  args: {
    steps: [
      makeRoom({ hand, top: opening, turn: 1, counts: [5, 6, 6, 6] }),
      makeRoom({ hand, top: opening, color: null, turn: 2, counts: [5, 5, 6, 6], lastAction: { seat: 1, move: 'play', card: bucket } }),
    ],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await pressNext(canvasElement);
    await expect(page.getByText('Bot 1 spilled the paint: any color goes')).toBeVisible();
    await expect(await page.findByTestId('splash', {}, slow)).toBeInTheDocument();
    await expect(await page.findByText('white', {}, slow)).toBeVisible();
    await expect(page.getByTestId('discard').firstElementChild).toHaveAttribute('data-color', 'white');
  },
};

const trappingWild4 = card('wild4', null);
export const BotDrawsFourAndTriggersATrap: Story = {
  name: 'Bot draws four and triggers a trap',
  args: {
    steps: [
      makeRoom({ hand: [...hand, trappingWild4], top: opening, turn: 0, counts: [6, 6, 6, 6], traps: 1 }),
      makeRoom({
        hand,
        top: trappingWild4,
        color: 'blue',
        turn: 2,
        counts: [5, 12, 6, 6],
        lastAction: { seat: 0, move: 'play', card: trappingWild4, sprung: 1 },
      }),
    ],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await pressNext(canvasElement);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '+4'))).toBe(true), slow);
    await expect(await page.findByTestId('trap-shout', {}, slow)).toHaveTextContent('+2');
    await expect(await page.findByRole('img', { name: '12 cards' }, slow)).toBeVisible();
    await expect(await page.findByText("Bot 2's turn", {}, slow)).toBeVisible();
  },
};

const yourBluff = card('wild4', null);
const caughtHand = [num('blue', 2), num('green', 4), num('yellow', 7)];
export const BotWinsChallenge: Story = {
  name: 'Bot wins challenge',
  args: {
    steps: [
      makeRoom({
        hand: caughtHand,
        top: yourBluff,
        color: 'yellow',
        turn: 1,
        counts: [3, 6, 6, 6],
        pendingDraw: 4,
        lastAction: { seat: 0, move: 'play', card: yourBluff },
      }),
      makeRoom({
        hand: [...caughtHand, num('red', 1), num('red', 2), num('red', 3), num('red', 4)],
        top: yourBluff,
        color: 'yellow',
        turn: 2,
        counts: [7, 6, 6, 6],
        lastAction: { seat: 1, move: 'challenge', target: 0, bluff: true, count: 4 },
      }),
    ],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await pressNext(canvasElement);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, 'challenge'))).toBe(true));
    const reaction = await page.findByTestId('challenge-reaction', {}, slow);
    await expect(reaction.dataset.reaction).toBe('shake');
    await expect(await page.findByText('7 cards', {}, slow)).toBeVisible();
    await expect(await page.findByText("Bot 2's turn", {}, slow)).toBeVisible();
  },
};

export const BotLosesAChallenge: Story = {
  name: 'Bot loses a challenge',
  args: { steps: botChallengesYou },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await pressNext(canvasElement);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, 'challenge'))).toBe(true));
    const reaction = await page.findByTestId('challenge-reaction', {}, slow);
    await expect(reaction.dataset.reaction).toBe('bounce');
    await expect(await page.findByText("Bot 2's turn", {}, slow)).toBeVisible();
  },
};

export const ThreeLatestActions: Story = {
  name: 'Three latest actions',
  tags: ['!dev'],
  args: {
    steps: [0, 1, 2, 3].map(seat =>
      makeRoom({ hand, top: opening, turn: (seat + 1) % 4, lastAction: { seat, move: seat === 0 ? 'pass' : 'draw' } }),
    ),
  },
  play: async ({ canvasElement }) => {
    for (let step = 0; step < 3; step++) await pressNext(canvasElement);
    const lines = within(within(canvasElement).getByTestId('action-log')).getAllByRole('listitem');
    await expect(lines.map(line => line.textContent)).toEqual(['Bot 1 drew a card', 'Bot 2 drew a card', 'Bot 3 drew a card']);
  },
};

export const ShowCardCounts: Story = {
  name: 'Show card counts',
  tags: ['!dev'],
  args: { steps: [makeRoom({ hand, top: opening, turn: 0, counts: [5, 23, 6, 1] })] },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.queryByTestId('seat-count')).toBeNull();
    await userEvent.click(page.getByRole('button', { name: 'Show card counts' }));
    await expect(page.getAllByTestId('seat-count').map(count => count.textContent)).toEqual(['23', '6', '1']);
  },
};

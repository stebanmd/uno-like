import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { card, makeRoom, num, sampleHand, yourTurn } from './fixtures';
import { Scenario } from './Scenario';

const meta = { title: 'Scenarios', component: Scenario } satisfies Meta<typeof Scenario>;
export default meta;
type Story = StoryObj<typeof meta>;

const hand = sampleHand();
const opening = num('red', 5);

const pressNext = (canvasElement: HTMLElement) => userEvent.click(within(canvasElement).getByRole('button', { name: 'Next' }));
const slow = { timeout: 4000 };
const shownShout = (canvasElement: HTMLElement, mark: string) => canvasElement.querySelector(`[data-testid="shout"][data-mark="${mark}"]`);
const isVisible = (element: Element | null) => element !== null && Number(getComputedStyle(element).opacity) > 0.5;

const skip = card('skip', 'red');
export const SkipLandsOnYou: Story = {
  args: {
    steps: [
      makeRoom({ hand, top: opening, turn: 2, counts: [5, 6, 6, 6] }),
      makeRoom(yourTurn({ hand, top: skip, counts: [5, 6, 5, 6], lastAction: { seat: 2, move: 'play', card: skip } }), {
        turnEndsAt: 1,
        turnMsLeft: 15000,
      }),
    ],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await pressNext(canvasElement);
    await expect(await page.findByText('Bot 3 is skipped', {}, slow)).toBeVisible();
    await expect(await page.findByText('Your turn', {}, slow)).toBeVisible();
    const timeRunning = canvasElement.querySelector('[class*="turnBar"] > div')!.getAnimations()[0].currentTime;
    await expect(Number(timeRunning)).toBeGreaterThan(800);
  },
};

export const TurnEndsWhileChoosingAColor: Story = {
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

const forgotten = num('blue', 4);
const justPlayed = num('red', 8);
const nothingToPlay = [num('blue', 2), num('green', 4), num('yellow', 7)];
const drawnGreen5 = num('green', 5);
export const YouDrawAPlayableCard: Story = {
  args: {
    steps: [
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
    ],
  },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    const page = within(canvasElement);
    await expect(page.queryByRole('button', { name: 'Play green 5' })).toBeNull();
    await expect(await page.findByRole('button', { name: 'Play green 5' }, slow)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Keep green 5' })).toBeVisible();
    await expect(within(page.getByTestId('hand')).getAllByRole('button')).toHaveLength(3);
  },
};

export const YouGetCaught: Story = {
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

const drawFour = card('wild4', null);
export const DrawFourOnABot: Story = {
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
export const DrawTwoOnABot: Story = {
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

export const DrawTwoOnYou: Story = {
  args: {
    steps: [
      makeRoom({ hand, top: opening, turn: 3, counts: [5, 6, 6, 6] }),
      makeRoom({
        hand: [...hand, num('green', 1), num('blue', 2)],
        top: drawTwo,
        turn: 1,
        counts: [7, 6, 6, 5],
        lastAction: { seat: 3, move: 'play', card: drawTwo },
      }),
    ],
  },
  play: async ({ canvasElement }) => {
    await pressNext(canvasElement);
    const page = within(canvasElement);
    await expect(page.getByText("Bot 3's turn")).toBeVisible();
    await expect(await page.findByText('Your turn', {}, slow)).toBeVisible();
    await expect(isVisible(shownShout(canvasElement, '+2'))).toBe(false);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '+2'))).toBe(true), slow);
    await expect(page.getByText('5 cards')).toBeVisible();
    await expect(await page.findByText('7 cards', {}, slow)).toBeVisible();
    await expect(await page.findByText("Bot 1's turn", {}, slow)).toBeVisible();
  },
};

const reverse = card('reverse', 'red');
export const ReverseByABot: Story = {
  args: {
    steps: [
      makeRoom({ hand, top: opening, turn: 2, counts: [5, 6, 6, 6] }),
      makeRoom({ hand, top: reverse, turn: 1, direction: -1, counts: [5, 6, 5, 6], lastAction: { seat: 2, move: 'play', card: reverse } }),
    ],
  },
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

const dealtHand = [...sampleHand(), num('green', 1), num('blue', 2)];
export const GameStart: Story = {
  args: {
    steps: [makeRoom({ hand: dealtHand, top: opening, turn: 1, counts: [7, 7, 7, 7], lastAction: null })],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByText('Dealing…')).toBeVisible();
    await expect(page.getByText('0 cards')).toBeVisible();
    await expect(await page.findByText('7 cards', {}, slow)).toBeVisible();
    await expect(page.getAllByRole('img', { name: '7 cards' })).toHaveLength(3);
    await expect(await page.findByText("Bot 1's turn", {}, slow)).toBeVisible();
  },
};

export const BotGetsCaught: Story = {
  args: {
    steps: [
      makeRoom({
        hand,
        top: justPlayed,
        turn: 3,
        counts: [5, 6, 1, 6],
        canCatch: true,
        lastAction: { seat: 2, move: 'play', card: justPlayed },
      }),
      makeRoom({ hand, top: justPlayed, turn: 3, counts: [5, 6, 3, 6], lastAction: { seat: 0, move: 'catch', target: 2 } }),
    ],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByRole('button', { name: 'Catch' })).toBeVisible();
    await pressNext(canvasElement);
    await expect(page.queryByRole('button', { name: 'Catch' })).toBeNull();
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '!'))).toBe(true));
    await expect(isVisible(shownShout(canvasElement, '+2'))).toBe(false);
    await waitFor(() => expect(isVisible(shownShout(canvasElement, '+2'))).toBe(true), slow);
    await expect(page.getByRole('img', { name: '1 card' })).toBeVisible();
    await expect(await page.findByRole('img', { name: '3 cards' }, slow)).toBeVisible();
  },
};

const lastTwo = [num('red', 3), num('blue', 3)];
export const YouCallLastCard: Story = {
  args: {
    steps: [
      makeRoom(yourTurn({ hand: lastTwo, top: opening, counts: [2, 6, 6, 6], canCallLast: true })),
      makeRoom(yourTurn({ hand: lastTwo, top: opening, counts: [2, 6, 6, 6], lastAction: { seat: 0, move: 'callLast' } })),
      makeRoom({
        hand: [lastTwo[1]],
        top: lastTwo[0],
        turn: 1,
        counts: [1, 6, 6, 6],
        lastAction: { seat: 0, move: 'play', card: lastTwo[0] },
      }),
    ],
  },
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

const secondLast = num('red', 9);
export const BotCallsLastCard: Story = {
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

const winningCard = num('red', 2);
export const YouWin: Story = {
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

const botWinningCard = num('red', 7);
export const YouLose: Story = {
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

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
    steps: [makeRoom(yourTurn({ hand, top: opening })), makeRoom({ hand, top: opening, turn: 1, counts: [5, 6, 6, 6] })],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await userEvent.click(page.getByRole('button', { name: 'wild' }));
    await expect(page.getByRole('dialog', { name: 'Choose a color' })).toBeVisible();
    await pressNext(canvasElement);
    await waitFor(() => expect(page.queryByRole('dialog', { name: 'Choose a color' })).toBeNull());
  },
};

const forgotten = num('blue', 4);
const justPlayed = num('red', 8);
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
    await waitFor(() => expect(page.getAllByTestId('shout').map(s => s.textContent)).toContain('!'));
    await waitFor(() => expect(shownShout(canvasElement, '+2')).toBeVisible(), slow);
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
    await waitFor(() => expect(shownShout(canvasElement, '+4')).toBeVisible(), slow);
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

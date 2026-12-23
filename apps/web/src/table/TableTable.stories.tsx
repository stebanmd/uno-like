import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { Table } from './Table';
import { cardsFallen } from '../landing/FloatingCards';
import { tableStoryArgs } from './tableStoryArgs';
import { card, makeRoom, num, seats, yourTurn } from '../tutorial/fixtures';

const meta = { title: 'Game/Table', component: Table, args: tableStoryArgs } satisfies Meta<typeof Table>;
export default meta;
type Story = StoryObj<typeof meta>;

export const YourTurn: Story = { name: 'Your turn', args: { room: makeRoom(yourTurn()) } };

export const FallenCards: Story = {
  name: 'Fallen cards',
  args: { room: makeRoom(yourTurn()) },
  beforeEach: () => {
    cardsFallen.untilReload = true;
    return () => {
      cardsFallen.untilReload = false;
    };
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('hand')).toHaveAttribute('data-fallen');
    for (const fan of canvas.getAllByRole('img', { name: /cards?$/ })) await expect(fan).toHaveAttribute('data-fallen');
  },
};

const drawnRed8 = num('red', 8);
export const DrewAPlayableCard: Story = {
  name: 'Drew a playable card',
  args: {
    room: makeRoom({
      hand: [num('blue', 2), num('green', 4), drawnRed8],
      turn: 0,
      playable: [drawnRed8.id],
      canPass: true,
      drawnCardId: drawnRed8.id,
      lastAction: { seat: 0, move: 'draw' },
    }),
  },
  play: async ({ canvas, args }) => {
    await expect(within(canvas.getByTestId('hand')).queryByRole('button', { name: 'red 8' })).toBeNull();
    await canvas.getByRole('button', { name: 'Keep red 8' }).click();
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'pass' });
    await canvas.getByRole('button', { name: 'Play red 8' }).click();
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'play', cardId: drawnRed8.id });
  },
};

export const TimeToPlay: Story = {
  name: 'Time to play',
  args: {
    room: makeRoom(
      {},
      {
        hostSeat: 2,
        seats: seats(4).map((s, i) => (i === 2 ? { ...s, name: 'Bea', bot: false } : s)),
        turnEndsAt: 1,
        turnMsLeft: 15000,
      },
    ),
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('Bea', { exact: false })).toHaveTextContent(/^👑 Bea$/);
    await expect(canvas.getAllByText(/👑/)).toHaveLength(1);
    await expect(canvasElement.querySelector('[class*="turnBar"]')).not.toBeNull();
  },
};

export const PlayedByABot: Story = {
  name: 'Played by a bot',
  args: { room: makeRoom({}, { seats: seats(4).map((s, i) => (i === 0 ? { ...s, takenOver: true } : s)) }) },
  play: async ({ canvas, args }) => {
    await canvas.getByRole('button', { name: "I'm back" }).click();
    await expect(args.actions.resume).toHaveBeenCalled();
  },
};

const wild4 = card('wild4', null);
export const ChallengeToCall: Story = {
  name: 'Challenge to call',
  args: {
    room: makeRoom(
      yourTurn({ top: wild4, pendingDraw: 4, canDraw: true, canChallenge: true, lastAction: { seat: 3, move: 'play', card: wild4 } }),
    ),
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Challenge' }));
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'challenge' });
  },
};

export const LastCardToCall: Story = {
  name: 'Last card to call',
  args: { room: makeRoom(yourTurn({ hand: [num('red', 1), num('blue', 2)], canCallLast: true })) },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Last card' }));
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'callLast' });
  },
};

export const CatchToCall: Story = {
  name: 'Catch to call',
  args: { room: makeRoom({ counts: [5, 6, 1, 6], turn: 3, canCatch: true, lastAction: { seat: 2, move: 'play', card: num('red', 4) } }) },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Catch' }));
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'catch' });
  },
};

export const PlayAgain: Story = {
  name: 'Play again',
  tags: ['!dev'],
  args: { room: makeRoom({ winner: 0 }, { phase: 'finished' }) },
  play: async ({ canvas, args }) => {
    (await canvas.findByRole('button', { name: 'Play again' }, { timeout: 3000 })).click();
    await expect(args.actions.start).toHaveBeenCalledWith();
  },
};

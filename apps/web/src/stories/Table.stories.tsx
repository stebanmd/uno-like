import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { Table } from '../Table';
import { makeRoom, num, seats, yourTurn } from './fixtures';

const meta = {
  title: 'Table/Table',
  component: Table,
  args: { room: makeRoom(), actions: { move: fn(), start: fn(), resume: fn() }, muted: true, onToggleMute: fn() },
} satisfies Meta<typeof Table>;
export default meta;
type Story = StoryObj<typeof meta>;

export const FourPlayers: Story = {};
export const FivePlayers: Story = { args: { room: makeRoom({ turn: 2 }, { seats: seats(5) }) } };
export const SixPlayers: Story = { args: { room: makeRoom({ counts: [5, 6, 6, 6, 6, 6], turn: 3 }) } };
export const SevenPlayers: Story = { args: { room: makeRoom({ counts: [5, 6, 6, 6, 6, 6, 6], turn: 4 }) } };
export const EightPlayers: Story = { args: { room: makeRoom({ counts: [5, 6, 6, 6, 6, 6, 6, 6], turn: 4 }) } };
export const YourTurn: Story = { args: { room: makeRoom(yourTurn()) } };
export const SomeoneElseHosts: Story = {
  args: { room: makeRoom({}, { hostSeat: 2 }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Bot 2', { exact: false })).toHaveTextContent('👑 Bot 2');
    await expect(canvas.getAllByText(/👑/)).toHaveLength(1);
  },
};
export const PlayedByABot: Story = {
  args: { room: makeRoom({}, { seats: seats(4).map((s, i) => (i === 0 ? { ...s, takenOver: true } : s)) }) },
  play: async ({ canvas, args }) => {
    await canvas.getByRole('button', { name: "I'm back" }).click();
    await expect(args.actions.resume).toHaveBeenCalled();
  },
};
export const LastCardToCall: Story = {
  args: { room: makeRoom(yourTurn({ hand: [num('red', 1), num('blue', 2)], canCallLast: true })) },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Last card' }));
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'callLast' });
  },
};
export const CatchAvailable: Story = {
  args: { room: makeRoom({ counts: [5, 6, 1, 6], turn: 3, canCatch: true, lastAction: { seat: 2, move: 'play', card: num('red', 4) } }) },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Catch' }));
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'catch' });
  },
};

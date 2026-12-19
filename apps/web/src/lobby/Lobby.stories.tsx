import type { SeatView } from '@lastcard/shared';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { expect, fn, spyOn, userEvent, waitFor, within } from 'storybook/test';
import { Lobby } from './Lobby';
import { makeRoom } from '../tutorial/fixtures';

const human = (name: string): SeatView => ({ name, bot: false, takenOver: false, connected: true });
const bot = (name: string): SeatView => ({ ...human(name), bot: true });
const lobby = (seats: SeatView[], you = 0) => makeRoom({}, { code: 'KRRV', phase: 'lobby', game: null, seats, you, hostSeat: 0 });

const meta = {
  title: 'Lobby',
  component: Lobby,
  args: { room: lobby([human('Ana')]), onAddBot: fn(), onRemoveBot: fn(), onStart: fn(), onCancelStart: fn() },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Lobby>;
export default meta;
type Story = StoryObj<typeof meta>;

export const YouCreatedARoom: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText('Ana · host · you')).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Start game' })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Add bot' }));
    await expect(args.onAddBot).toHaveBeenCalled();
  },
};

export const ReadyToStart: Story = {
  args: { room: lobby([human('Ana'), human('Bea'), bot('Cleo'), bot('Hugo')]) },
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Cleo' }));
    await expect(args.onRemoveBot).toHaveBeenCalledWith('Cleo');
    await userEvent.click(canvas.getByRole('button', { name: 'Start game' }));
    await expect(args.onStart).toHaveBeenCalled();
  },
};

export const FullRoom: Story = {
  args: { room: lobby([human('Ana'), ...['Ada', 'Cleo', 'Dante', 'Elis', 'Hugo', 'Iris'].map(bot), human('Bea')]) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('8 of 4–8 seats')).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Add bot' })).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Start game' })).toBeVisible();
  },
};

export const YouJoinedARoom: Story = {
  args: { room: lobby([human('Steban'), bot('Kira'), bot('Rita'), human('Bea')], 3) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Waiting for the host to start…')).toBeVisible();
    await expect(canvas.getByText('Bea · you')).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Add bot' })).toBeNull();
    await expect(canvas.queryByRole('button', { name: /^Remove/ })).toBeNull();
  },
};

export const StackingIsOn: Story = {
  args: { room: { ...lobby([human('Ana'), human('Bea'), bot('Cleo')], 1), rules: { stacking: true, drawUntilMatch: false } } },
  play: async ({ canvas }) => {
    const rules = within(canvas.getByRole('region', { name: 'House rules' }));
    await expect(rules.getByText('Stack +2 and +4: On')).toBeInTheDocument();
    await expect(rules.queryByText(/Draw until you match/)).not.toBeInTheDocument();
  },
};

export const BaseRules: Story = {
  args: { room: { ...lobby([human('Ana'), human('Bea'), bot('Cleo')], 1), rules: { stacking: false, drawUntilMatch: false } } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No house rules')).toBeVisible();
    await expect(canvas.getByText('The game runs with the base rules.')).toBeVisible();
  },
};

export const StartingTheGame: Story = {
  args: { room: { ...lobby([human('Ana'), human('Bea'), bot('Cleo'), bot('Hugo')]), startMsLeft: 3600 } },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('status', { name: 'The game is starting' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await expect(args.onCancelStart).toHaveBeenCalled();
  },
};

export const GuestSeesTheCountdown: Story = {
  args: { room: { ...lobby([human('Steban'), human('Bea'), bot('Cleo'), bot('Hugo')], 1), startMsLeft: 3600 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status', { name: 'The game is starting' })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Cancel' })).toBeNull();
  },
};

export const GuestSeesTheStartCancelled: Story = {
  args: { room: { ...lobby([human('Steban'), human('Bea'), bot('Cleo'), bot('Hugo')], 1), startMsLeft: 3600 } },
  render: function CancelAfterAMoment(args) {
    const [room, setRoom] = useState(args.room);
    useEffect(() => {
      const cancel = setTimeout(() => setRoom(r => ({ ...r, startMsLeft: null })), 300);
      return () => clearTimeout(cancel);
    }, []);
    return <Lobby {...args} room={room} />;
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('status', { name: 'The start was cancelled' })).toBeVisible();
    await waitFor(() => expect(canvas.queryByRole('status')).toBeNull(), { timeout: 3000 });
  },
};

export const CopyTheJoinLink: Story = {
  play: async ({ canvas }) => {
    const write = spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    await userEvent.click(canvas.getByRole('button', { name: 'Copy link' }));
    await expect(write).toHaveBeenCalledWith(`${location.origin}/?join=KRRV`);
    await expect(await canvas.findByRole('button', { name: 'Link copied' })).toBeVisible();
    write.mockRestore();
  },
};

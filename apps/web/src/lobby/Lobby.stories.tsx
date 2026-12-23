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
  args: { room: lobby([human('Ana')]), onStart: fn(), onCancelStart: fn() },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Lobby>;
export default meta;
type Story = StoryObj<typeof meta>;

export const YouCreatedARoom: Story = {
  name: 'You created a room',
  tags: ['!dev'],
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText('Ana · host · you')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Start game' }));
    const modal = within(canvas.getByRole('dialog', { name: "Who's playing" }));
    await expect(modal.getByText('1 joined, so at least 3 bots are needed to reach 4 players.')).toBeVisible();
    await expect(modal.getByRole('button', { name: 'Fewer bots' })).toBeDisabled();
    await userEvent.click(modal.getByRole('button', { name: 'More bots' }));
    await userEvent.click(modal.getByRole('button', { name: 'Start game' }));
    await expect(args.onStart).toHaveBeenCalledWith(4);
  },
};

export const EnoughPeopleToStart: Story = {
  name: 'Enough people to start',
  args: { room: lobby(['Ana', 'Bea', 'Cid', 'Dia'].map(human)) },
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Start game' }));
    const modal = within(canvas.getByRole('dialog', { name: "Who's playing" }));
    await expect(modal.getByText('4 players. Bots are optional.')).toBeVisible();
    await userEvent.click(modal.getByRole('button', { name: 'Start game' }));
    await expect(args.onStart).toHaveBeenCalledWith(0);
  },
};

export const PeopleTakeSeatsBeforeBots: Story = {
  name: 'People take seats before bots',
  args: { room: lobby(['Ana', 'Bea', 'Cid', 'Dia'].map(human)) },
  render: function SomeoneJoinsWhileChoosing(args) {
    const [room, setRoom] = useState(args.room);
    return (
      <>
        <button onClick={() => setRoom(r => ({ ...r, seats: [...r.seats, human('Eli')] }))}>Eli joins</button>
        <Lobby {...args} room={room} />
      </>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Start game' }));
    const modal = within(canvas.getByRole('dialog', { name: "Who's playing" }));
    for (let i = 0; i < 4; i++) await userEvent.click(modal.getByRole('button', { name: 'More bots' }));
    await expect(modal.getByRole('button', { name: 'More bots' })).toBeDisabled();
    canvas.getByRole('button', { name: 'Eli joins', hidden: true }).click();
    await expect(await modal.findByText('8 players. Bots are optional.')).toBeVisible();
    await expect(modal.getByText('3')).toBeVisible();
  },
};

export const FullRoom: Story = {
  name: 'Full room',
  tags: ['!dev'],
  args: { room: lobby(['Ana', 'Ada', 'Cleo', 'Dante', 'Elis', 'Hugo', 'Iris', 'Bea'].map(human)) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('8 of 4–8 seats')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Start game' }));
    const modal = within(canvas.getByRole('dialog', { name: "Who's playing" }));
    await expect(modal.getByText('The table is full.')).toBeVisible();
    await expect(modal.getByRole('button', { name: 'More bots' })).toBeDisabled();
  },
};

export const YouJoinedARoom: Story = {
  name: 'You join a room',
  args: { room: lobby([human('Steban'), human('Bea')], 1) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Waiting for the host to start…')).toBeVisible();
    await expect(canvas.getByText('Bea · you')).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Start game' })).toBeNull();
  },
};

export const StackingIsOn: Story = {
  name: 'Stacking is on',
  tags: ['!dev'],
  args: {
    room: {
      ...lobby([human('Ana'), human('Bea'), bot('Cleo')], 1),
      rules: { stacking: true, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
    },
  },
  play: async ({ canvas }) => {
    const rules = within(canvas.getByRole('region', { name: 'House rules' }));
    await expect(rules.getByText('Stack +2 and +4: On')).toBeInTheDocument();
    await expect(rules.queryByText(/Draw until you match/)).not.toBeInTheDocument();
  },
};

export const BaseRules: Story = {
  name: 'Base rules',
  tags: ['!dev'],
  args: {
    room: {
      ...lobby([human('Ana'), human('Bea'), bot('Cleo')], 1),
      rules: { stacking: false, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No house rules')).toBeVisible();
    await expect(canvas.getByText('The game runs with the base rules.')).toBeVisible();
  },
};

export const LearnWhatTheRulesDo: Story = {
  name: 'Learn what the rules do',
  tags: ['!dev'],
  args: { room: lobby([human('Ana'), human('Bea')], 1) },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'How house rules work' }));
    const dialog = within(await canvas.findByRole('dialog', { name: 'How house rules work' }));
    await expect(dialog.getByText('Draw until you match')).toBeVisible();
    await userEvent.click(dialog.getByRole('button', { name: 'Close' }));
    await expect(canvas.queryByRole('dialog')).toBeNull();
  },
};

export const StartingTheGame: Story = {
  name: 'Starting the game',
  args: { room: { ...lobby([human('Ana'), human('Bea'), bot('Cleo'), bot('Hugo')]), startMsLeft: 3600 } },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('status', { name: 'The game is starting' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await expect(args.onCancelStart).toHaveBeenCalled();
  },
};

export const GuestSeesTheCountdown: Story = {
  name: 'Guest sees countdown',
  args: { room: { ...lobby([human('Steban'), human('Bea'), bot('Cleo'), bot('Hugo')], 1), startMsLeft: 3600 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status', { name: 'The game is starting' })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Cancel' })).toBeNull();
  },
};

export const GuestSeesTheStartCancelled: Story = {
  name: 'Guest sees countdown cancelled',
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
  name: 'Copy the join link',
  tags: ['!dev'],
  play: async ({ canvas }) => {
    const write = spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    await userEvent.click(canvas.getByRole('button', { name: 'Copy link' }));
    await expect(write).toHaveBeenCalledWith(`${location.origin}/?join=KRRV`);
    await expect(await canvas.findByRole('button', { name: 'Link copied' })).toBeVisible();
    write.mockRestore();
  },
};

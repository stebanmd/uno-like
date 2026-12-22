import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { Table } from './Table';
import { tableStoryArgs } from './tableStoryArgs';
import { card, makeRoom, num, seats } from '../tutorial/fixtures';

const meta = { title: 'Game/House Rules', component: Table, args: tableStoryArgs } satisfies Meta<typeof Table>;
export default meta;
type Story = StoryObj<typeof meta>;

export const SeeTheActiveHouseRules: Story = {
  name: 'See active house rules',
  args: {
    room: makeRoom(
      {},
      { rules: { stacking: true, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false } },
    ),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'House rules' }));
    const dialog = within(await canvas.findByRole('dialog', { name: 'House rules' }));
    await expect(dialog.getByText('Stack +2 and +4')).toBeVisible();
    await expect(dialog.queryByText('Draw until you match')).toBeNull();
    await expect(dialog.queryByText('No house rules', { selector: 'strong' })).toBeNull();
  },
};

export const SeeNoHouseRules: Story = {
  name: 'See no house rules',
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'House rules' }));
    const dialog = within(await canvas.findByRole('dialog', { name: 'House rules' }));
    await expect(dialog.getByText('No house rules', { selector: 'strong' })).toBeVisible();
    await userEvent.click(dialog.getByRole('button', { name: 'Close' }));
    await expect(canvas.queryByRole('dialog')).toBeNull();
    await expect(args.onLeave).not.toHaveBeenCalled();
  },
};

const blue2Draw = card('draw2', 'blue');
export const AStackComesYourWay: Story = {
  name: 'A stack comes your way',
  args: {
    room: makeRoom({
      hand: [num('red', 3), blue2Draw, num('green', 7)],
      top: card('draw2', 'red'),
      turn: 0,
      pendingDraw: 6,
      playable: [blue2Draw.id],
      canDraw: true,
      lastAction: { seat: 3, move: 'play', card: card('draw2', 'red') },
    }),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('stack-total')).toHaveTextContent('+6');
    await expect(canvas.getByText('Stack a +2 or draw 6')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Draw 6 cards' })).toBeEnabled();
    await expect(within(canvas.getByTestId('hand')).getByRole('button', { name: 'blue draw two' })).toBeEnabled();
  },
};

const drawnRed8 = num('red', 8);
export const KeepingDrawsAgainWhenDrawingUntilYouMatch: Story = {
  name: "Draw 'til match found a card",
  args: {
    room: makeRoom({ hand: [num('blue', 2), drawnRed8], turn: 0, playable: [drawnRed8.id], canDraw: true, drawnCardId: drawnRed8.id }),
  },
  play: async ({ canvas, args }) => {
    await canvas.getByRole('button', { name: 'Keep red 8 and draw again' }).click();
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'draw' });
  },
};

const playedBlue2 = num('blue', 2);
const twinBlue2 = num('blue', 2);
const jumpInRoom = (jumpInMsLeft: number) =>
  makeRoom(
    {
      hand: [twinBlue2, num('green', 4)],
      top: playedBlue2,
      color: 'blue',
      turn: 2,
      jumpIn: [twinBlue2.id],
      lastAction: { seat: 1, move: 'play', card: playedBlue2 },
    },
    { jumpInMsLeft },
  );

export const JumpIn: Story = {
  name: 'Jump in',
  args: { room: jumpInRoom(1500) },
  play: async ({ canvas, args }) => {
    const twinInHand = canvas.getByRole('button', { name: 'blue 2' });
    await expect(twinInHand.className).toMatch(/playable/);
    await expect(twinInHand).toBeDisabled();
    await canvas.getByRole('button', { name: 'Jump in with blue 2' }).click();
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'jumpIn', cardId: twinBlue2.id });
  },
};

export const JumpInWindowCloses: Story = {
  name: 'Jump in window closes',
  tags: ['!dev'],
  args: { room: jumpInRoom(200) },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Jump in with blue 2' })).toBeNull());
    await expect(canvas.getByRole('button', { name: 'blue 2' }).className).not.toMatch(/playable/);
  },
};

const wild4 = card('wild4', null);
export const ChallengeAvailable: Story = {
  name: 'Challenge available',
  args: {
    room: makeRoom({
      top: wild4,
      color: 'green',
      turn: 0,
      pendingDraw: 4,
      canDraw: true,
      canChallenge: true,
      lastAction: { seat: 3, move: 'play', card: wild4 },
    }),
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Challenge' }));
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'challenge' });
  },
};

const redSwap = card('swap', 'red');
export const PickWhoToSwapWith: Story = {
  name: 'Pick who to swap with',
  args: {
    room: makeRoom({ hand: [num('blue', 3), redSwap], top: num('red', 6), turn: 0, playable: [redSwap.id] }),
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'red swap' }));
    await expect(canvas.getByText('Pick a player to swap hands with')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('button', { name: /^Swap hands with/ })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'red swap' }));
    await userEvent.click(canvas.getByRole('button', { name: `Swap hands with ${seats(4)[2].name}` }));
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'play', cardId: redSwap.id, swapWith: 2 });
  },
};

export const SwapsWithTheFewestWhenTimeRunsOut: Story = {
  name: 'Swaps with the fewest when time runs out',
  tags: ['!dev'],
  args: {
    room: makeRoom(
      { hand: [num('blue', 3), redSwap], top: num('red', 6), turn: 0, playable: [redSwap.id], counts: [2, 6, 3, 5] },
      { turnEndsAt: 1, turnMsLeft: 1500 },
    ),
  },
  play: async ({ args, canvas, userEvent }) => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    await userEvent.click(canvas.getByRole('button', { name: 'red swap' }));
    await waitFor(() => expect(args.actions.move).toHaveBeenCalledWith({ type: 'play', cardId: redSwap.id, swapWith: 2 }), {
      timeout: 600,
    });
  },
};

const tnt = card('tnt', null);
const trap = card('trap', null);
export const ChaoticCardsPlayStraightAway: Story = {
  name: 'Chaotic cards play straight away',
  args: {
    room: makeRoom({
      hand: [num('blue', 3), tnt, trap],
      top: num('green', 6),
      color: 'green',
      turn: 0,
      playable: [tnt.id, trap.id],
      canDraw: true,
      traps: 2,
    }),
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByTestId('trap')).toHaveTextContent('×2');
    await expect(canvas.getByRole('button', { name: 'Draw a card, a trap is set' })).toBeEnabled();
    await userEvent.click(canvas.getByRole('button', { name: 'TNT' }));
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'play', cardId: tnt.id });
    await userEvent.click(canvas.getByRole('button', { name: 'trap' }));
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'play', cardId: trap.id });
    await expect(canvas.queryByRole('dialog')).toBeNull();
  },
};

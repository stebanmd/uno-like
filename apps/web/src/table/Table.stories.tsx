import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor, within } from 'storybook/test';
import { Table } from './Table';
import { card, makeRoom, num, seats, yourTurn } from '../tutorial/fixtures';

const meta = {
  title: 'Table/Table',
  component: Table,
  args: { room: makeRoom(), actions: { move: fn(), start: fn(), resume: fn() }, muted: true, onToggleMute: fn(), onLeave: fn() },
} satisfies Meta<typeof Table>;
export default meta;
type Story = StoryObj<typeof meta>;

export const FourPlayers: Story = {};
export const FivePlayers: Story = { args: { room: makeRoom({ turn: 2 }, { seats: seats(5) }) } };
export const SixPlayers: Story = { args: { room: makeRoom({ counts: [5, 6, 6, 6, 6, 6], turn: 3 }) } };
export const SevenPlayers: Story = { args: { room: makeRoom({ counts: [5, 6, 6, 6, 6, 6, 6], turn: 4 }) } };
export const EightPlayers: Story = { args: { room: makeRoom({ counts: [5, 6, 6, 6, 6, 6, 6, 6], turn: 4 }) } };
export const YourTurn: Story = { args: { room: makeRoom(yourTurn()) } };
const drawnRed8 = num('red', 8);
const afterDrawingRed8 = makeRoom({
  hand: [num('blue', 2), num('green', 4), drawnRed8],
  turn: 0,
  playable: [drawnRed8.id],
  canPass: true,
  drawnCardId: drawnRed8.id,
  lastAction: { seat: 0, move: 'draw' },
});
export const DrewAPlayableCard: Story = {
  args: { room: afterDrawingRed8 },
  play: async ({ canvas, args }) => {
    await expect(within(canvas.getByTestId('hand')).queryByRole('button', { name: 'red 8' })).toBeNull();
    await canvas.getByRole('button', { name: 'Keep red 8' }).click();
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'pass' });
    await canvas.getByRole('button', { name: 'Play red 8' }).click();
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'play', cardId: drawnRed8.id });
  },
};
const playedBlue2 = num('blue', 2);
const twinBlue2 = num('blue', 2);
export const JumpIn: Story = {
  args: {
    room: makeRoom(
      {
        hand: [twinBlue2, num('green', 4)],
        top: playedBlue2,
        color: 'blue',
        turn: 2,
        jumpIn: [twinBlue2.id],
        lastAction: { seat: 1, move: 'play', card: playedBlue2 },
      },
      { jumpInMsLeft: 1500 },
    ),
  },
  play: async ({ canvas, args }) => {
    const twinInHand = canvas.getByRole('button', { name: 'blue 2' });
    await expect(twinInHand.className).toMatch(/playable/);
    await expect(twinInHand).toBeDisabled();
    await canvas.getByRole('button', { name: 'Jump in with blue 2' }).click();
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'jumpIn', cardId: twinBlue2.id });
  },
};
export const JumpInWindowCloses: Story = {
  args: {
    room: makeRoom(
      {
        hand: [twinBlue2, num('green', 4)],
        top: playedBlue2,
        color: 'blue',
        turn: 2,
        jumpIn: [twinBlue2.id],
        lastAction: { seat: 1, move: 'play', card: playedBlue2 },
      },
      { jumpInMsLeft: 200 },
    ),
  },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Jump in with blue 2' })).toBeNull());
    await expect(canvas.getByRole('button', { name: 'blue 2' }).className).not.toMatch(/playable/);
  },
};
export const PlayAgain: Story = {
  args: { room: makeRoom({ winner: 0 }, { phase: 'finished' }) },
  play: async ({ canvas, args }) => {
    (await canvas.findByRole('button', { name: 'Play again' }, { timeout: 3000 })).click();
    await expect(args.actions.start).toHaveBeenCalledWith();
  },
};

export const KeepingDrawsAgainWhenDrawingUntilYouMatch: Story = {
  args: {
    room: makeRoom({ hand: [num('blue', 2), drawnRed8], turn: 0, playable: [drawnRed8.id], canDraw: true, drawnCardId: drawnRed8.id }),
  },
  play: async ({ canvas, args }) => {
    await canvas.getByRole('button', { name: 'Keep red 8 and draw again' }).click();
    await expect(args.actions.move).toHaveBeenCalledWith({ type: 'draw' });
  },
};
export const SomeoneElseHosts: Story = {
  args: {
    room: makeRoom({}, { hostSeat: 2, seats: seats(4).map((s, i) => (i === 2 ? { ...s, name: 'Bea', bot: false } : s)) }),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Bea', { exact: false })).toHaveTextContent(/^👑 Bea$/);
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

const wild4 = card('wild4', null);
export const ChallengeAvailable: Story = {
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

const blue2 = card('draw2', 'blue');
export const AStackComesYourWay: Story = {
  args: {
    room: makeRoom({
      hand: [num('red', 3), blue2, num('green', 7)],
      top: card('draw2', 'red'),
      turn: 0,
      pendingDraw: 6,
      playable: [blue2.id],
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

export const SeeNoHouseRules: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'House rules' }));
    const dialog = within(await canvas.findByRole('dialog', { name: 'House rules' }));
    await expect(dialog.getByText('No house rules', { selector: 'strong' })).toBeVisible();
    await userEvent.click(dialog.getByRole('button', { name: 'Close' }));
    await expect(canvas.queryByRole('dialog')).toBeNull();
    await expect(args.onLeave).not.toHaveBeenCalled();
  },
};

export const SeeTheActiveHouseRules: Story = {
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

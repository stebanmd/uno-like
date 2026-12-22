import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { cardsFallen } from './landing/FloatingCards';
import { StatsScreen } from './StatsScreen';

const meta = {
  title: 'Your Record',
  component: StatsScreen,
  args: {
    stats: { wins: 7, losses: 5 },
    rivals: [
      { name: 'Kira', bot: true, played: 12, wins: 5 },
      { name: 'Kira', bot: false, played: 3, wins: 2 },
      { name: 'Rita', bot: true, played: 9, wins: 0 },
    ],
    onBack: fn(),
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof StatsScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const NoGamesYet: Story = {
  name: 'No games yet',
  args: { stats: { wins: 0, losses: 0 }, rivals: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/No games yet/)).toBeVisible();
    await expect(canvas.queryByText('Win rate')).toBeNull();
  },
};

export const WithGames: Story = {
  name: 'With games',
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText('Played').nextSibling).toHaveTextContent('12');
    await expect(canvas.getByText('Wins').nextSibling).toHaveTextContent('7');
    await expect(canvas.getByText('Losses').nextSibling).toHaveTextContent('5');
    await expect(canvas.getByText('Win rate').nextSibling).toHaveTextContent('58%');
    const rivals = within(canvas.getByRole('region', { name: 'Rivals' }));
    const rows = rivals.getAllByRole('listitem');
    await expect(rows[0]).toHaveTextContent('Kira');
    await expect(rows[0]).toHaveTextContent('beat you 5 of 12 games');
    await expect(rows[1]).toHaveTextContent('beat you 2 of 3 games');
    await expect(rows).toHaveLength(2);
    await expect(rivals.queryByText('Rita')).toBeNull();
    await userEvent.click(rivals.getByRole('button', { name: 'Show all' }));
    await expect(rivals.getAllByRole('listitem')[2]).toHaveTextContent('Rita');
    await expect(rivals.getAllByRole('listitem')[2]).toHaveTextContent('beat you 0 of 9 games');
    await userEvent.click(rivals.getByRole('button', { name: 'Show top winners' }));
    await expect(rivals.queryByText('Rita')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    await expect(args.onBack).toHaveBeenCalled();
  },
};

export const NobodyBeatYouYet: Story = {
  name: 'Nobody beat you yet',
  tags: ['!dev'],
  args: { stats: { wins: 2, losses: 0 }, rivals: [{ name: 'Rita', bot: true, played: 2, wins: 0 }] },
  play: async ({ canvas }) => {
    const rivals = within(canvas.getByRole('region', { name: 'Rivals' }));
    await expect(rivals.getByText('Nobody has beaten you yet.')).toBeVisible();
    await userEvent.click(rivals.getByRole('button', { name: 'Show all' }));
    await expect(rivals.getByText('Rita')).toBeVisible();
  },
};

export const OnlyTheFiveTopWinnersByDefault: Story = {
  name: 'Only the five top winners by default',
  tags: ['!dev'],
  args: { rivals: Array.from({ length: 10 }, (_, i) => ({ name: `Bot ${i}`, bot: true, played: 10, wins: 10 - i })) },
  play: async ({ canvas }) => {
    const rivals = within(canvas.getByRole('region', { name: 'Rivals' }));
    await expect(rivals.getAllByRole('listitem')).toHaveLength(5);
    await userEvent.click(rivals.getByRole('button', { name: 'Show all' }));
    await expect(rivals.getAllByRole('listitem')).toHaveLength(10);
  },
};

const FALL_CARDS_CODE = ['skip', 'number', 'reverse', 'number', 'draw2', 'draw2'];

export const SecretSequenceDropsTheCards: Story = {
  name: 'Secret sequence drops the cards',
  beforeEach: () => {
    cardsFallen.untilReload = false;
  },
  play: async ({ canvas, canvasElement }) => {
    const floating = canvasElement.querySelector('[data-clickable]')!;
    const tap = (kind: string) => userEvent.click(floating.querySelector(`[data-kind="${kind}"]`)!);
    const wins = canvas.getByText('Wins');

    for (const kind of ['skip', 'number', 'number']) await tap(kind);
    for (const kind of FALL_CARDS_CODE.slice(2)) await tap(kind);
    await userEvent.click(wins);
    await expect(floating).not.toHaveAttribute('data-fallen');

    for (const kind of FALL_CARDS_CODE) await tap(kind);
    await userEvent.click(wins);
    await expect(floating).toHaveAttribute('data-fallen');

    await userEvent.click(wins);
    await expect(floating).toHaveAttribute('data-fallen');
  },
};

export const SecretSequenceLeavesHints: Story = {
  name: 'Secret sequence leaves hints',
  tags: ['!dev'],
  beforeEach: () => {
    cardsFallen.untilReload = false;
  },
  play: async ({ canvas, canvasElement }) => {
    const floating = canvasElement.querySelector('[data-clickable]')!;
    const card = (kind: string) => floating.querySelector(`[data-kind="${kind}"]`)!;
    const tilt = (kind: string) => card(kind).parentElement!.style.getPropertyValue('--hits');
    const tap = (kind: string) => userEvent.click(card(kind));
    const winsBox = canvas.getByText('Wins').parentElement!;

    for (const kind of FALL_CARDS_CODE.slice(0, 4)) await tap(kind);
    await expect(tilt('skip')).toBe('1');
    await expect(tilt('number')).toBe('2');
    await expect(tilt('draw2')).toBe('0');
    await expect(winsBox).not.toHaveAttribute('data-last-step');

    for (const kind of FALL_CARDS_CODE.slice(4)) await tap(kind);
    await expect(tilt('draw2')).toBe('2');
    await expect(winsBox).toHaveAttribute('data-last-step');

    await tap('reverse');
    await expect(winsBox).not.toHaveAttribute('data-last-step');
    for (const kind of ['skip', 'number', 'reverse', 'draw2']) await expect(tilt(kind)).toBe('0');
  },
};

export const CardsStayFallenUntilReload: Story = {
  name: 'Cards stay fallen until reload',
  tags: ['!dev'],
  beforeEach: () => {
    cardsFallen.untilReload = true;
    return () => {
      cardsFallen.untilReload = false;
    };
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-clickable]')).toBeNull();
  },
};

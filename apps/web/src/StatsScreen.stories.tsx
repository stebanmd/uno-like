import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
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

export const WithGames: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText('Played').nextSibling).toHaveTextContent('12');
    await expect(canvas.getByText('Wins').nextSibling).toHaveTextContent('7');
    await expect(canvas.getByText('Losses').nextSibling).toHaveTextContent('5');
    await expect(canvas.getByText('Win rate').nextSibling).toHaveTextContent('58%');
    const rivals = within(canvas.getByRole('region', { name: 'Rivals' }));
    const rows = rivals.getAllByRole('listitem');
    await expect(rows[0]).toHaveTextContent('Kira');
    await expect(rows[0]).toHaveTextContent('beat you 5 of 12');
    await expect(rows[1]).toHaveTextContent('beat you 2 of 3');
    await expect(rows[2]).toHaveTextContent('beat you 0 of 9');
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    await expect(args.onBack).toHaveBeenCalled();
  },
};

export const NoGamesYet: Story = {
  args: { stats: { wins: 0, losses: 0 }, rivals: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/No games yet/)).toBeVisible();
    await expect(canvas.queryByText('Win rate')).toBeNull();
  },
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { StatsScreen } from './StatsScreen';

const meta = {
  title: 'Your Record',
  component: StatsScreen,
  args: { stats: { wins: 7, losses: 5 }, onBack: fn() },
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
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    await expect(args.onBack).toHaveBeenCalled();
  },
};

export const NoGamesYet: Story = {
  args: { stats: { wins: 0, losses: 0 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/No games yet/)).toBeVisible();
    await expect(canvas.queryByText('Win rate')).toBeNull();
  },
};

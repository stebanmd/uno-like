import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, within } from 'storybook/test';
import { RoundOver } from './RoundOver';
import { makeRoom } from '../tutorial/fixtures';

const meta = {
  title: 'Table/RoundOver',
  component: RoundOver,
  args: { room: makeRoom({ winner: 0 }, { phase: 'finished' }), onPlayAgain: fn(), onLeave: fn() },
} satisfies Meta<typeof RoundOver>;
export default meta;
type Story = StoryObj<typeof meta>;

const slow = { timeout: 3000 };

export const YouWin: Story = {
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement.ownerDocument.body).findByRole('heading', {}, slow)).toHaveTextContent('You win!');
  },
};

export const YouWinAsGuest: Story = { args: { room: makeRoom({ winner: 0 }, { phase: 'finished', hostSeat: 1 }) } };

export const SomeoneElseWins: Story = {
  args: { room: makeRoom({ winner: 2 }, { phase: 'finished' }) },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await expect(await page.findByRole('heading', {}, slow)).toHaveTextContent('Bot 2 wins');
    await expect(page.getByText('Better luck next time…')).toBeVisible();
  },
};

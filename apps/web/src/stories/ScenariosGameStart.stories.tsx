import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { makeRoom, num, sampleHand } from '../tutorial/fixtures';
import { Scenario } from '../tutorial/Scenario';
import { slow } from './helpers';

const meta = { title: 'Scenarios/Game start', component: Scenario } satisfies Meta<typeof Scenario>;
export default meta;
type Story = StoryObj<typeof meta>;

const dealtHand = [...sampleHand(), num('green', 1), num('blue', 2)];

export const GameStart: Story = {
  name: 'Game start',
  args: {
    steps: [makeRoom({ hand: dealtHand, top: num('red', 5), turn: 1, counts: [7, 7, 7, 7], lastAction: null })],
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByText('Dealing…')).toBeVisible();
    await expect(page.getByText('0 cards')).toBeVisible();
    await expect(await page.findByText('7 cards', {}, slow)).toBeVisible();
    await expect(page.getAllByRole('img', { name: '7 cards' })).toHaveLength(3);
    await expect(await page.findByText("Bot 1's turn", {}, slow)).toBeVisible();
  },
};

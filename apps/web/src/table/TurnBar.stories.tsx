import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { TurnBar } from './TurnBar';

const meta = {
  title: 'Game/Table/Turn bar',
  component: TurnBar,
  args: { turnMs: 15000, waiting: false },
  tags: ['!dev'],
} satisfies Meta<typeof TurnBar>;
export default meta;
type Story = StoryObj<typeof meta>;

const barOf = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-waiting]')!;

export const HiddenAtTheStartOfATurn: Story = {
  args: { msLeft: 15000 },
  play: async ({ canvasElement }) => {
    await expect(barOf(canvasElement)).not.toBeVisible();
  },
};

export const ShownForTheLastTenSeconds: Story = {
  args: { msLeft: 9000 },
  play: async ({ canvasElement }) => {
    await expect(barOf(canvasElement)).toBeVisible();
  },
};

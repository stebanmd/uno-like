import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { HowToPlay } from './HowToPlay';

const meta = {
  title: 'How to play',
  component: HowToPlay,
  args: { onBack: fn() },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof HowToPlay>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Rules: Story = {
  name: 'Rules',
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('heading', { name: 'House rules' })).toBeVisible();
    await expect(canvas.getByText('Stack +2 and +4')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Got it' }));
    await expect(args.onBack).toHaveBeenCalled();
  },
};

export const SeeAnExample: Story = {
  name: 'See an example',
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'See an example: +2' }));
    const example = canvas.getByRole('dialog', { name: 'Example: +2' });
    await expect(example).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await expect(canvas.queryByRole('dialog', { name: 'Example: +2' })).not.toBeInTheDocument();
  },
};

export const HouseRuleExamples: Story = {
  name: 'House rule examples',
  tags: ['!dev'],
  play: async ({ canvas }) => {
    const titles = ['Stack +2 and +4', 'Draw until you match', 'Jump in', 'Challenge', "Swap 'n Twist", 'TNT', 'Trap', 'Paint Bucket'];
    await expect(canvas.getByRole('heading', { name: 'Chaotic Cards' })).toBeVisible();
    for (const title of titles) await expect(canvas.getByRole('button', { name: `See an example: ${title}` })).toBeVisible();
  },
};

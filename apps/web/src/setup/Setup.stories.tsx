import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { Setup } from './Setup';

const meta = {
  title: 'Setup',
  component: Setup,
  args: { mode: 'solo', initialRules: { stacking: false, drawUntilMatch: false }, onConfirm: fn(), onBack: fn() },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Setup>;
export default meta;
type Story = StoryObj<typeof meta>;

export const PlaySolo: Story = {
  play: async ({ canvas, args }) => {
    const stacking = canvas.getByRole('checkbox', { name: 'Stack +2 and +4' });
    await expect(stacking).not.toBeChecked();
    await userEvent.click(stacking);
    await userEvent.click(canvas.getByRole('button', { name: 'Start game' }));
    await expect(args.onConfirm).toHaveBeenCalledWith({ stacking: true, drawUntilMatch: false });
  },
};

export const CreateARoom: Story = {
  args: { mode: 'room', initialRules: { stacking: true, drawUntilMatch: false } },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('checkbox', { name: 'Stack +2 and +4' })).toBeChecked();
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    await expect(args.onBack).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Create room' }));
    await expect(args.onConfirm).toHaveBeenCalledWith({ stacking: true, drawUntilMatch: false });
  },
};

export const DrawUntilYouMatch: Story = {
  play: async ({ canvas, args }) => {
    const rule = canvas.getByRole('checkbox', { name: 'Draw until you match' });
    await expect(rule).not.toBeChecked();
    await userEvent.click(rule);
    await userEvent.click(canvas.getByRole('button', { name: 'Start game' }));
    await expect(args.onConfirm).toHaveBeenCalledWith({ stacking: false, drawUntilMatch: true });
  },
};

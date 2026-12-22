import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { Setup } from './Setup';

const meta = {
  title: 'Setup',
  component: Setup,
  args: {
    mode: 'solo',
    initialRules: { stacking: false, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
    onConfirm: fn(),
    onBack: fn(),
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Setup>;
export default meta;
type Story = StoryObj<typeof meta>;

export const PlaySolo: Story = {
  name: 'Play solo',
  play: async ({ canvas, args }) => {
    const stacking = canvas.getByRole('switch', { name: 'Stack +2 and +4' });
    await expect(stacking).not.toBeChecked();
    await userEvent.click(stacking);
    await userEvent.click(canvas.getByRole('button', { name: 'Start game' }));
    await expect(args.onConfirm).toHaveBeenCalledWith(
      { stacking: true, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
      3,
    );
  },
};

export const ChooseOpponents: Story = {
  name: 'Choose opponents',
  tags: ['!dev'],
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('radio', { name: '3' })).toBeChecked();
    await userEvent.click(canvas.getByRole('radio', { name: '7' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Start game' }));
    await expect(args.onConfirm).toHaveBeenCalledWith(
      { stacking: false, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
      7,
    );
  },
};

export const CreateARoom: Story = {
  name: 'Create a room',
  args: {
    mode: 'room',
    initialRules: { stacking: true, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
  },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('switch', { name: 'Stack +2 and +4' })).toBeChecked();
    await userEvent.click(canvas.getByRole('button', { name: 'Leave' }));
    await expect(args.onBack).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Create room' }));
    await expect(args.onConfirm).toHaveBeenCalledWith(
      { stacking: true, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
      3,
    );
    await expect(canvas.queryByRole('radio', { name: '3' })).not.toBeInTheDocument();
  },
};

export const DrawUntilYouMatch: Story = {
  name: 'Draw until you match',
  tags: ['!dev'],
  play: async ({ canvas, args }) => {
    const rule = canvas.getByRole('switch', { name: 'Draw until you match' });
    await expect(rule).not.toBeChecked();
    await userEvent.click(rule);
    await userEvent.click(canvas.getByRole('button', { name: 'Start game' }));
    await expect(args.onConfirm).toHaveBeenCalledWith(
      { stacking: false, drawUntilMatch: true, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false },
      3,
    );
  },
};

export const LearnWhatTheRulesDo: Story = {
  name: 'Learn what the rules do',
  tags: ['!dev'],
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'How house rules work' }));
    const dialog = within(await canvas.findByRole('dialog', { name: 'How house rules work' }));
    await expect(dialog.getByText('Stack +2 and +4')).toBeVisible();
    await expect(dialog.getByText('Draw until you match')).toBeVisible();
    await userEvent.click(dialog.getByRole('button', { name: 'Close' }));
    await expect(canvas.queryByRole('dialog')).toBeNull();
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
};

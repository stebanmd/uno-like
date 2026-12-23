import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { PrivacyNotice } from './PrivacyNotice';
import { PrivacyScreen } from './PrivacyScreen';

const meta = {
  title: 'Privacy',
  component: PrivacyScreen,
  args: { onBack: fn(), onClear: fn() },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PrivacyScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

const onDetails = fn();
const onAccept = fn();

export const Notice: Story = {
  name: 'Notice',
  render: () => <PrivacyNotice onDetails={onDetails} onAccept={onAccept} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'What we save' }));
    await expect(onDetails).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'OK' }));
    await expect(onAccept).toHaveBeenCalled();
  },
};

export const WhatWeSave: Story = {
  name: 'What we save',
};

export const ClearMyData: Story = {
  name: 'Clear my data',
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Clear my data' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await expect(args.onClear).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Clear my data' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Yes, erase it' }));
    await expect(args.onClear).toHaveBeenCalled();
  },
};

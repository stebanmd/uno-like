import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, userEvent } from 'storybook/test';
import { useState } from 'react';
import { Landing } from './Landing';
import { Toasts } from '../Toasts';
import type { Notice } from '../connection/useRoom';

const meta = {
  title: 'Landing',
  component: Landing,
  args: { onSolo: fn(), onCreate: fn(), onJoin: fn(), onStats: fn(), onHowToPlay: fn(), onPrivacy: fn() },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Landing>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Play: Story = {
  name: 'Play',
  play: async ({ canvas, args }) => {
    const name = canvas.getByLabelText('Your name');
    fireEvent.change(name, { target: { value: '' } });
    await expect(canvas.getByRole('button', { name: 'Play solo' })).toBeDisabled();
    fireEvent.change(name, { target: { value: 'Ana' } });
    await userEvent.click(canvas.getByRole('button', { name: 'Create a room' }));
    await expect(args.onCreate).toHaveBeenCalledWith('Ana');
  },
};

export const Join: Story = {
  name: 'Join',
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'Join' }));
    fireEvent.change(canvas.getByLabelText('Your name'), { target: { value: 'Bea' } });
    fireEvent.change(canvas.getByLabelText('Room code'), { target: { value: 'ab cd' } });
    await expect(canvas.getByLabelText('Room code')).toHaveValue('ABCD');
    await userEvent.click(canvas.getByRole('button', { name: 'Join room' }));
    await expect(args.onJoin).toHaveBeenCalledWith('ABCD', 'Bea');
  },
};

function LandingWhereJoiningIsRefused({ reason }: { reason: string }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  return (
    <>
      <Landing
        onSolo={fn()}
        onCreate={fn()}
        onJoin={() => setNotices([{ id: 1, text: reason }])}
        onStats={fn()}
        onHowToPlay={fn()}
        onPrivacy={fn()}
      />
      <Toasts notices={notices} onDismiss={id => setNotices(shown => shown.filter(n => n.id !== id))} />
    </>
  );
}

export const JoinAFullRoom: Story = {
  name: 'Join a full room',
  render: () => <LandingWhereJoiningIsRefused reason="The room is full" />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'Join' }));
    fireEvent.change(canvas.getByLabelText('Your name'), { target: { value: 'Bea' } });
    fireEvent.change(canvas.getByLabelText('Room code'), { target: { value: 'IITI' } });
    await userEvent.click(canvas.getByRole('button', { name: 'Join room' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent('The room is full');
    await expect(canvas.getByRole('button', { name: 'Join room' })).toBeVisible();
  },
};

export const OpenYourRecord: Story = {
  name: 'Open your record',
  tags: ['!dev'],
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Your record' }));
    await expect(args.onStats).toHaveBeenCalled();
  },
};

export const HowToPlay: Story = {
  name: 'How to play',
  tags: ['!dev'],
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'How to play' }));
    await expect(args.onHowToPlay).toHaveBeenCalled();
  },
};

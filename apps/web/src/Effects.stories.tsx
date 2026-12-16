import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { expect, fn } from 'storybook/test';
import { ColorReveal } from './ColorReveal';
import { ShoutBalloon } from './ShoutBalloon';
import { SkipPulse } from './SkipPulse';

function Stage({ children }: { children: ReactNode }) {
  return (
    <div style={{ position: 'relative', width: 140, height: 100, margin: 80, borderRadius: 12, background: 'rgba(0,0,0,0.35)' }}>
      {children}
    </div>
  );
}

const meta = { title: 'Table/Effects', parameters: { layout: 'centered' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const SkipPulseOnSeat: Story = {
  render: () => (
    <Stage>
      <SkipPulse delay={0} onDone={fn()} />
    </Stage>
  ),
};
export const LastCardShout: Story = {
  render: () => (
    <Stage>
      <ShoutBalloon mark="1" onDone={fn()} />
    </Stage>
  ),
};
export const CatchShout: Story = {
  render: () => (
    <Stage>
      <ShoutBalloon mark="!" onDone={fn()} />
    </Stage>
  ),
};
export const DrawTwoShout: Story = {
  render: () => (
    <Stage>
      <ShoutBalloon mark="+2" onDone={fn()} />
    </Stage>
  ),
};
export const DrawFourShout: Story = {
  render: () => (
    <Stage>
      <ShoutBalloon mark="+4" onDone={fn()} />
    </Stage>
  ),
};
export const ColorRevealBlue: Story = {
  render: () => (
    <Stage>
      <ColorReveal color="blue" delay={0} onDone={fn()} />
    </Stage>
  ),
  play: async ({ canvasElement }) => {
    const chosen = [...canvasElement.querySelectorAll('[data-chosen="true"]')].map(petal => petal.getAttribute('data-color'));
    await expect(chosen).toEqual(['blue']);
  },
};

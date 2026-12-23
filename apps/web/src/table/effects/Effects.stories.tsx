import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { expect, fn } from 'storybook/test';
import { Blast } from './Blast';
import { ChallengeReaction } from './ChallengeReaction';
import { ShoutBalloon } from './ShoutBalloon';
import { SkipPulse } from './SkipPulse';
import { Splash } from './Splash';
import { TrapShout } from './TrapShout';
import { Card, TRAP } from '../../cards/Card';
import { num } from '../../tutorial/fixtures';
import tableStyles from '../Table.module.css';

function Stage({ children }: { children: ReactNode }) {
  return (
    <div style={{ position: 'relative', width: 140, height: 100, margin: 80, borderRadius: 12, background: 'rgba(0,0,0,0.35)' }}>
      {children}
    </div>
  );
}

function OnTheTable({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 220, height: 160, margin: 60 }}>
      <div style={{ position: 'relative', display: 'inline-flex' }}>{children}</div>
    </div>
  );
}

const meta = { title: 'Game/Effects', parameters: { layout: 'centered' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const SkipPulseOnSeat: Story = {
  name: 'Skip pulse on seat',
  render: () => (
    <Stage>
      <SkipPulse delay={0} onDone={fn()} />
    </Stage>
  ),
};
export const LastCardShout: Story = {
  name: 'Last card shout',
  render: () => (
    <Stage>
      <ShoutBalloon mark="1" onDone={fn()} />
    </Stage>
  ),
};
export const CatchShout: Story = {
  name: 'Catch shout',
  render: () => (
    <Stage>
      <ShoutBalloon mark="!" onDone={fn()} />
    </Stage>
  ),
};
export const DrawTwoShout: Story = {
  name: 'Draw 2 shout',
  render: () => (
    <Stage>
      <ShoutBalloon mark="+2" onDone={fn()} />
    </Stage>
  ),
};
export const DrawFourShout: Story = {
  name: 'Draw 4 shout',
  render: () => (
    <Stage>
      <ShoutBalloon mark="+4" onDone={fn()} />
    </Stage>
  ),
};
export const ChallengeShout: Story = {
  name: 'Challenge shout',
  render: () => (
    <Stage>
      <ShoutBalloon mark="challenge" onDone={fn()} />
    </Stage>
  ),
};
export const ChallengeWon: Story = {
  name: 'Challenge won (bot seat animation)',
  render: () => (
    <Stage>
      <ChallengeReaction bluff delay={0} onDone={fn()} />
    </Stage>
  ),
  play: async ({ canvas }) => {
    await expect((await canvas.findByTestId('challenge-reaction')).dataset.reaction).toBe('shake');
  },
};
export const ChallengeDefeat: Story = {
  name: 'Challenge defeat (bot seat animation)',
  render: () => (
    <Stage>
      <ChallengeReaction bluff={false} delay={0} onDone={fn()} />
    </Stage>
  ),
  play: async ({ canvas }) => {
    await expect((await canvas.findByTestId('challenge-reaction')).dataset.reaction).toBe('bounce');
  },
};
export const TntPlayed: Story = {
  name: 'TNT played',
  render: () => (
    <OnTheTable>
      <Card card={num('red', 5)} />
      <Blast delay={0} onDone={fn()} />
    </OnTheTable>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('blast')).toBeInTheDocument();
  },
};
export const TrapPlayed: Story = {
  name: 'Trap played',
  render: () => (
    <OnTheTable>
      <Card card={null} />
      <span className={tableStyles.trap} data-testid="trap">
        {TRAP}
      </span>
    </OnTheTable>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('trap')).toBeVisible();
  },
};
export const TrapTriggered: Story = {
  name: 'Trap triggered',
  render: () => (
    <Stage>
      <TrapShout count={2} delay={0} onDone={fn()} />
    </Stage>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('trap-shout')).toHaveTextContent('+2');
  },
};
export const PaintSplash: Story = {
  name: 'Paint splash',
  render: () => (
    <OnTheTable>
      <Card card={num('red', 5)} />
      <Splash delay={0} onDone={fn()} />
    </OnTheTable>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('splash')).toBeInTheDocument();
  },
};

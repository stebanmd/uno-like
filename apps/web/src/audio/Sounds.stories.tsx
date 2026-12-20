import type { Meta, StoryObj } from '@storybook/react-vite';
import { playSfx, unlockAudio } from './engine';
import type { Sfx } from './turnSound';

function SoundButton({ sfx }: { sfx: Sfx }) {
  const play = () => {
    unlockAudio();
    playSfx(sfx);
  };
  return (
    <button className="primary" onClick={play}>
      Play {sfx}
    </button>
  );
}

const meta = { title: 'Sounds', component: SoundButton, parameters: { layout: 'centered' } } satisfies Meta<typeof SoundButton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Tick: Story = { args: { sfx: 'tick' } };
export const YourTurn: Story = { args: { sfx: 'yourTurn' } };
export const Reverse: Story = { args: { sfx: 'reverse' } };
export const LastCard: Story = { args: { sfx: 'lastCard' } };
export const Whistle: Story = { args: { sfx: 'whistle' } };
export const Victory: Story = { args: { sfx: 'victory' } };
export const Cancel: Story = { args: { sfx: 'cancel' } };
export const CardsFall: Story = { args: { sfx: 'cardsFall' } };
export const JumpIn: Story = { args: { sfx: 'jumpIn' } };
export const Challenge: Story = { args: { sfx: 'challenge' } };
export const ChallengeWon: Story = { args: { sfx: 'challengeWon' } };
export const ChallengeLost: Story = { args: { sfx: 'challengeLost' } };
export const Swap: Story = { args: { sfx: 'swap' } };
export const Twist: Story = { args: { sfx: 'twist' } };
export const Tnt: Story = { args: { sfx: 'tnt' } };
export const TrapSet: Story = { args: { sfx: 'trapSet' } };
export const TrapSnap: Story = { args: { sfx: 'trapSnap' } };

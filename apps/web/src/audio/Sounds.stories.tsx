import type { Meta, StoryObj } from '@storybook/react-vite';
import { playSfx, unlockAudio } from './engine';
import type { Sfx } from './turnSound';

const SOUNDS: Record<Sfx, string> = {
  tick: 'Tick',
  yourTurn: 'Your turn',
  skip: 'Skip',
  reverse: 'Reverse',
  lastCard: 'Last card',
  whistle: 'Whistle',
  victory: 'Victory',
  defeat: 'Defeat',
  cancel: 'Cancel',
  cardsFall: 'Cards fall',
  jumpIn: 'Jump in',
  challenge: 'Challenge',
  challengeWon: 'Challenge won',
  challengeLost: 'Challenge lost',
  swap: 'Swap',
  twist: 'Twist',
  tnt: 'TNT',
  trapSet: 'Trap set',
  trapSnap: 'Trap snap',
  paint: 'Paint splash',
};

const play = (sfx: Sfx) => {
  unlockAudio();
  playSfx(sfx);
};

function AllSounds() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, padding: 24, maxWidth: 560 }}>
      {(Object.keys(SOUNDS) as Sfx[]).map(sfx => (
        <button key={sfx} className="primary" onClick={() => play(sfx)}>
          {SOUNDS[sfx]}
        </button>
      ))}
    </div>
  );
}

const meta = { title: 'Sounds', component: AllSounds, parameters: { layout: 'centered' } } satisfies Meta<typeof AllSounds>;
export default meta;

export const AllTheSounds: StoryObj<typeof meta> = { name: 'All sounds' };

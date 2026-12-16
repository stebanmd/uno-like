import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Hand } from './Hand';
import { makeGame, yourTurn } from './stories/fixtures';

const meta = {
  title: 'Cards/Hand',
  component: Hand,
  args: { view: makeGame(yourTurn()), myTurn: true, onPlay: fn() },
  decorators: [
    Story => (
      <div style={{ paddingTop: 80 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Hand>;
export default meta;
type Story = StoryObj<typeof meta>;

export const YourTurn: Story = {};
export const NotYourTurn: Story = { args: { view: makeGame(), myTurn: false } };

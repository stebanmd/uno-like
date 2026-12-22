import type { Meta, StoryObj } from '@storybook/react-vite';
import type { Color } from '@lastcard/shared';
import { expect, fn } from 'storybook/test';
import { OpponentSeat as OpponentSeatComponent } from './OpponentSeat';
import { PlayerHand as PlayerHandComponent } from './PlayerHand';
import { card, makeGame, num, yourTurn } from '../tutorial/fixtures';
import { TurnBar } from './TurnBar';

const meta = {
  title: 'Game/Hands',
  decorators: [
    Story => (
      <div style={{ paddingTop: 80 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta;
export default meta;

interface PlayerHandArgs {
  cards: number;
  timer: boolean;
  myTurn: boolean;
}

const COLORS_IN_TURN: Color[] = ['red', 'blue', 'green', 'yellow'];
const handOf = (count: number) =>
  Array.from({ length: count }, (_, i) => (i % 7 === 6 ? card('wild', null) : num(COLORS_IN_TURN[i % 4], (i * 3) % 10)));
const TURN_MS = 15000;

export const PlayerHand: StoryObj<PlayerHandArgs> = {
  name: 'Player hand',
  args: { cards: 7, timer: true, myTurn: true },
  argTypes: { cards: { control: { type: 'range', min: 1, max: 30 } } },
  render: ({ cards, timer, myTurn }) => (
    <PlayerHandComponent
      view={makeGame(yourTurn({ hand: handOf(cards) }))}
      myTurn={myTurn}
      turnText={myTurn ? 'Your turn' : "Bot 1's turn"}
      timer={timer && <TurnBar key={cards} msLeft={TURN_MS} turnMs={TURN_MS} waiting={!myTurn} />}
      onPlay={fn()}
      onKeep={fn()}
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('7 cards')).toBeVisible();
    await expect(canvasElement.querySelector('[data-waiting]')).not.toBeNull();
  },
};

export const PlayerHandWithoutTimer: StoryObj<PlayerHandArgs> = {
  ...PlayerHand,
  name: 'Player hand without timer',
  tags: ['!dev'],
  args: { cards: 15, timer: false, myTurn: false },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('15 cards')).toBeVisible();
    await expect(canvasElement.querySelector('[data-waiting]')).toBeNull();
  },
};

interface OpponentSeatArgs {
  name: string;
  player: 'human' | 'bot' | 'host';
  cards: number;
  timer: boolean;
}

export const OpponentSeat: StoryObj<OpponentSeatArgs> = {
  name: 'Opponent seat',
  args: { name: 'Ana', player: 'host', cards: 6, timer: true },
  argTypes: {
    player: { control: 'inline-radio', options: ['human', 'bot', 'host'] },
    cards: { control: { type: 'range', min: 0, max: 30 } },
  },
  render: ({ name, player, cards, timer }) => (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <OpponentSeatComponent
        seat={{ name, bot: player === 'bot', takenOver: false, connected: true }}
        host={player === 'host'}
        count={cards}
        active={timer}
        timer={timer && <TurnBar key={name} msLeft={TURN_MS} turnMs={TURN_MS} waiting={false} />}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('👑 Ana')).toBeVisible();
    await expect(canvas.getByRole('img', { name: '6 cards' })).toBeVisible();
    await expect(canvasElement.querySelector('[data-waiting]')).not.toBeNull();
  },
};

export const OpponentSeatBot: StoryObj<OpponentSeatArgs> = {
  ...OpponentSeat,
  name: 'Opponent seat (bot)',
  tags: ['!dev'],
  args: { name: 'Fausto', player: 'bot', cards: 1, timer: false },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('🤖 Fausto')).toBeVisible();
    await expect(canvas.getByRole('img', { name: '1 card' })).toBeVisible();
    await expect(canvasElement.querySelector('[data-waiting]')).toBeNull();
  },
};

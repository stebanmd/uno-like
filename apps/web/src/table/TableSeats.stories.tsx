import type { Meta, StoryObj } from '@storybook/react-vite';
import { Table } from './Table';
import { tableStoryArgs } from './tableStoryArgs';
import { makeRoom, seats } from '../tutorial/fixtures';

const meta = { title: 'Game/Seats', component: Table, args: tableStoryArgs } satisfies Meta<typeof Table>;
export default meta;
type Story = StoryObj<typeof meta>;

export const FourPlayers: Story = { name: 'Four players' };
export const FivePlayers: Story = { name: 'Five players', args: { room: makeRoom({ turn: 2 }, { seats: seats(5) }) } };
export const SixPlayers: Story = { name: 'Six players', args: { room: makeRoom({ counts: [5, 6, 6, 6, 6, 6], turn: 3 }) } };
export const SevenPlayers: Story = { name: 'Seven players', args: { room: makeRoom({ counts: [5, 6, 6, 6, 6, 6, 6], turn: 4 }) } };
export const EightPlayers: Story = { name: 'Eight players', args: { room: makeRoom({ counts: [5, 6, 6, 6, 6, 6, 6, 6], turn: 4 }) } };

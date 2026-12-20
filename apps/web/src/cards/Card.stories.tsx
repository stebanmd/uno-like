import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { Card } from './Card';
import { card, num } from '../tutorial/fixtures';

const meta = { title: 'Cards', component: Card, args: { card: num('red', 7) } } satisfies Meta<typeof Card>;
export default meta;
type Story = StoryObj<typeof meta>;

const withMargin = [
  (Story: () => ReactNode) => (
    <div style={{ padding: 24 }}>
      <Story />
    </div>
  ),
];

export const Number: Story = { decorators: withMargin };
export const FaceDown: Story = { args: { card: null }, decorators: withMargin };

const everyKind = [
  num('red', 0),
  num('yellow', 5),
  num('green', 9),
  card('skip', 'blue'),
  card('reverse', 'red'),
  card('draw2', 'yellow'),
  card('swap', 'green'),
  card('twist', 'blue'),
  card('tnt', null),
  card('trap', null),
  card('wild', null),
  card('wild4', null),
];

export const AllKinds: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, padding: 24, ['--w' as string]: '84px' }}>
      {everyKind.map(c => (
        <Card key={c.id} card={c} />
      ))}
      <Card card={null} />
    </div>
  ),
};

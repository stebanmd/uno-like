import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card } from './Card';
import { card, num } from './stories/fixtures';

const meta = { title: 'Cards/Card', component: Card, args: { card: num('red', 7) } } satisfies Meta<typeof Card>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Number: Story = {};
export const FaceDown: Story = { args: { card: null } };

const everyKind = [
  num('red', 0),
  num('yellow', 5),
  num('green', 9),
  card('skip', 'blue'),
  card('reverse', 'red'),
  card('draw2', 'yellow'),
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

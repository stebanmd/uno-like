import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card } from './Card';
import { card, num } from '../tutorial/fixtures';

const meta = { title: 'Cards', component: Card, args: { card: num('red', 7) } } satisfies Meta<typeof Card>;
export default meta;
type Story = StoryObj<typeof meta>;

export const SingleCard: Story = {
  name: 'Single card',
  render: () => (
    <div style={{ padding: 24, ['--w' as string]: '320px' }}>
      <Card card={num('red', 5)} />
    </div>
  ),
};

const rows = [
  [null],
  [num('red', 0), num('yellow', 5), num('green', 9), card('skip', 'blue'), card('reverse', 'red'), card('draw2', 'yellow')],
  [card('wild', null), card('wild4', null)],
  [card('swap', 'green'), card('twist', 'blue')],
  [card('tnt', null), card('trap', null), card('paint', null)],
];

export const AllKinds: Story = {
  name: 'All kinds',
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 24, ['--w' as string]: '84px' }}>
      {rows.map((row, i) => (
        <div key={i} style={{ display: 'flex', gap: 12 }}>
          {row.map((c, j) => (
            <Card key={c?.id ?? j} card={c} />
          ))}
        </div>
      ))}
    </div>
  ),
};

export const Painted: Story = {
  name: 'Painted',
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 24, ['--w' as string]: '84px' }}>
      {rows.slice(1, -1).map((row, i) => (
        <div key={i} style={{ display: 'flex', gap: 12 }}>
          {row.map(c => (
            <Card key={c!.id} card={c} painted />
          ))}
        </div>
      ))}
    </div>
  ),
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, waitFor, within } from 'storybook/test';
import { card, makeRoom, num, sampleHand, yourTurn } from '../tutorial/fixtures';
import { Scenario } from '../tutorial/Scenario';

const meta = {
  title: 'Others/Many cards on a phone',
  component: Scenario,
  parameters: { viewport: { options: { phone: { name: 'Phone', styles: { width: '375px', height: '812px' } } } } },
  globals: { viewport: { value: 'phone' } },
} satisfies Meta<typeof Scenario>;
export default meta;
type Story = StoryObj<typeof meta>;

const opening = num('red', 5);

const bigHand = [
  ...sampleHand(),
  num('red', 1),
  num('blue', 6),
  num('green', 8),
  num('yellow', 2),
  card('skip', 'blue'),
  card('reverse', 'green'),
  card('draw2', 'yellow'),
  num('red', 7),
  card('wild4', null),
  num('blue', 0),
  num('green', 3),
];
export const ManyCardsOnAPhone: Story = {
  name: 'Many cards on a phone',
  args: { steps: [makeRoom(yourTurn({ hand: bigHand, top: opening, counts: [bigHand.length, 4, 6, 3] }))] },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByText(`${bigHand.length} cards`)).toBeVisible();
    const handRow = page.getByTestId('hand');
    await expect(within(handRow).getAllByRole('button')).toHaveLength(bigHand.length);
    await expect(handRow.scrollWidth).toBeGreaterThan(handRow.clientWidth);
    await fireEvent.wheel(handRow, { deltaY: 120 });
    await waitFor(() => expect(handRow.scrollLeft).toBeGreaterThan(0));
  },
};

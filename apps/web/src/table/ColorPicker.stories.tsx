import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { ColorPicker } from './ColorPicker';
import { ColorReveal } from './effects/ColorReveal';

const meta = { title: 'Game/Change colors', component: ColorPicker, args: { onPick: fn(), onCancel: fn() } } satisfies Meta<
  typeof ColorPicker
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  name: 'You choose',
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement.ownerDocument.body).queryByTestId('cross-centre')).toBeNull();
  },
};

export const HoverNamesTheColor: Story = {
  name: 'Hover names the color',
  tags: ['!dev'],
  play: async ({ canvasElement, args }) => {
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.hover(page.getByRole('button', { name: 'Yellow' }));
    await expect(page.getByTestId('cross-centre')).toHaveTextContent('Yellow');
    await userEvent.click(page.getByRole('button', { name: 'Yellow' }));
    await expect(args.onPick).toHaveBeenCalledWith('yellow');
  },
};

export const EscapeCancelsAfterClickingTheSheet: Story = {
  name: 'Escape cancels after clicking the sheet',
  tags: ['!dev'],
  play: async ({ canvasElement, args }) => {
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(page.getByRole('heading', { name: 'Choose a color' }));
    await userEvent.keyboard('{Escape}');
    await expect(args.onCancel).toHaveBeenCalled();
  },
};

export const OtherPlayerChooses: Story = {
  name: 'Other player chooses',
  parameters: { layout: 'centered' },
  render: () => (
    <div style={{ position: 'relative', width: 140, height: 100, margin: 80, borderRadius: 12, background: 'rgba(0,0,0,0.35)' }}>
      <ColorReveal color="blue" delay={0} onDone={fn()} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const chosen = [...canvasElement.querySelectorAll('[data-chosen="true"]')].map(petal => petal.getAttribute('data-color'));
    await expect(chosen).toEqual(['blue']);
  },
};

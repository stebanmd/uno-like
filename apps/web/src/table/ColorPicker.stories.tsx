import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { ColorPicker } from './ColorPicker';

const meta = { title: 'Table/ColorPicker', component: ColorPicker, args: { onPick: fn(), onCancel: fn() } } satisfies Meta<
  typeof ColorPicker
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement.ownerDocument.body).queryByTestId('cross-centre')).toBeNull();
  },
};

export const HoverNamesTheColor: Story = {
  play: async ({ canvasElement, args }) => {
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.hover(page.getByRole('button', { name: 'Yellow' }));
    await expect(page.getByTestId('cross-centre')).toHaveTextContent('Yellow');
    await userEvent.click(page.getByRole('button', { name: 'Yellow' }));
    await expect(args.onPick).toHaveBeenCalledWith('yellow');
  },
};

export const EscapeCancelsAfterClickingTheSheet: Story = {
  play: async ({ canvasElement, args }) => {
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(page.getByRole('heading', { name: 'Choose a color' }));
    await userEvent.keyboard('{Escape}');
    await expect(args.onCancel).toHaveBeenCalled();
  },
};

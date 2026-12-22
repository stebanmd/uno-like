import { userEvent, within } from 'storybook/test';

export const pressNext = (canvasElement: HTMLElement) => userEvent.click(within(canvasElement).getByRole('button', { name: 'Next' }));
export const slow = { timeout: 4000 };
export const shownShout = (canvasElement: HTMLElement, mark: string) =>
  canvasElement.querySelector(`[data-testid="shout"][data-mark="${mark}"]`);
export const isVisible = (element: Element | null) => element !== null && Number(getComputedStyle(element).opacity) > 0.5;

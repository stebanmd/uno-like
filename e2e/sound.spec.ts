import { expect, test } from '@playwright/test';
import { openAs, startWithBots } from './helpers';

test('mute is remembered across reloads', async ({ browser }) => {
  const page = await openAs(browser, 'Ana');
  await page.getByRole('button', { name: 'Play solo' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  const mute = page.getByRole('button', { name: 'Mute sound' });
  await expect(mute).toHaveAttribute('aria-pressed', 'false');
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await page.getByRole('button', { name: 'Play solo' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.getByRole('button', { name: 'Mute sound' })).toHaveAttribute('aria-pressed', 'true');
});

test('reloading mid-game logs no errors, before or after the first tap', async ({ browser }) => {
  const page = await openAs(browser, 'Ana');
  const errors: string[] = [];
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', e => errors.push(e.message));
  await page.getByRole('button', { name: 'Create a room' }).click();
  await page.getByRole('button', { name: 'Create room' }).click();
  await startWithBots(page);
  await expect(page.getByTestId('hand')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('hand')).toBeVisible();
  await page.getByTestId('hand').click({ position: { x: 2, y: 2 } });
  expect(errors).toEqual([]);
});

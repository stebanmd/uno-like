import { expect, test } from '@playwright/test';
import { createAndJoin, openAs } from './helpers';

test('a guest can leave a lobby and stays out after a reload', async ({ browser }) => {
  const { host, guest } = await createAndJoin(browser);
  await expect(host.getByRole('listitem').filter({ hasText: 'Bea' })).toBeVisible();
  await guest.getByRole('button', { name: 'Leave' }).click();
  await expect(guest.getByRole('button', { name: 'Play solo' })).toBeVisible();
  await guest.reload();
  await expect(guest.getByRole('button', { name: 'Play solo' })).toBeVisible();
  await expect(host.getByRole('listitem').filter({ hasText: 'Bea' })).toHaveCount(0);
});

test('a solo player can leave mid-game', async ({ browser }) => {
  const page = await openAs(browser, 'Ana');
  await page.getByRole('button', { name: 'Play solo' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.getByTestId('hand')).toBeVisible();
  await page.getByRole('button', { name: 'Leave' }).click();
  await expect(page.getByRole('button', { name: 'Play solo' })).toBeVisible();
});

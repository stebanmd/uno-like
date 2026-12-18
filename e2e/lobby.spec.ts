import { expect, test } from '@playwright/test';
import { createAndJoin } from './helpers';

test('two players meet in a lobby and the host fills it with bots', async ({ browser }) => {
  const { host, guest } = await createAndJoin(browser);
  for (const page of [host, guest]) {
    await expect(page.getByRole('listitem').filter({ hasText: 'Ana' })).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: 'Bea' })).toBeVisible();
  }
  const start = host.getByRole('button', { name: 'Start game' });
  await expect(start).toHaveCount(0);
  await host.getByRole('button', { name: 'Add bot' }).click();
  await host.getByRole('button', { name: 'Add bot' }).click();
  await expect(start).toBeVisible();
  await expect(guest.getByRole('button', { name: 'Start game' })).toHaveCount(0);
  await expect(guest.getByRole('list', { name: 'Players' }).getByRole('listitem')).toHaveCount(4);
});

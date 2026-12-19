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

test('everyone sees a countdown before the game starts, and the host can cancel it', async ({ browser }) => {
  const { host, guest } = await createAndJoin(browser);
  await host.getByRole('button', { name: 'Add bot' }).click();
  await host.getByRole('button', { name: 'Add bot' }).click();
  const countdown = (page: typeof host) => page.getByRole('status', { name: 'The game is starting' });

  await host.getByRole('button', { name: 'Start game' }).click();
  await expect(countdown(host)).toBeVisible();
  await expect(countdown(guest)).toBeVisible();
  await expect(guest.getByRole('button', { name: 'Cancel' })).toHaveCount(0);
  await host.getByRole('button', { name: 'Cancel' }).click();
  await expect(countdown(host)).toBeHidden();
  await expect(guest.getByRole('status', { name: 'The start was cancelled' })).toBeVisible();
  await expect(host.getByRole('status', { name: 'The start was cancelled' })).toHaveCount(0);
  await expect(countdown(guest)).toBeHidden();
  await expect(guest.getByTestId('room-code')).toBeVisible();

  await host.getByRole('button', { name: 'Start game' }).click();
  await expect(countdown(guest)).toBeVisible();
  await expect(guest.getByTestId('room-code')).toBeHidden();
  await expect(countdown(guest)).toBeHidden();
});

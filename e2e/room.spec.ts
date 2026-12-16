import { expect, test } from '@playwright/test';
import { startRoom } from './helpers';

test('both players see the table', async ({ browser }) => {
  const { host, guest } = await startRoom(browser);
  for (const page of [host, guest]) {
    await expect(page.getByTestId('hand').getByRole('button').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Draw a card' })).toBeVisible();
  }
});

test('an idle player is replaced by a bot and others are told', async ({ browser }) => {
  const { host, guest } = await startRoom(browser);
  await expect(host.getByRole('status').filter({ hasText: 'Bea is now played by a bot' })).toBeVisible();
  await expect(guest.getByText('A bot is playing for you.')).toBeVisible();
  await guest.getByRole('button', { name: "I'm back" }).click();
  await expect(guest.getByText('A bot is playing for you.')).toBeHidden();
});

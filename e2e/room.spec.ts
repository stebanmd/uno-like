import { expect, test } from '@playwright/test';
import { openAs, startRoom } from './helpers';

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

test('the guest sees the house rules the host chose', async ({ browser }) => {
  const host = await openAs(browser, 'Ana');
  await host.getByRole('button', { name: 'Create a room' }).click();
  await host.getByRole('checkbox', { name: 'Stack +2 and +4' }).check();
  await host.getByRole('button', { name: 'Create room' }).click();
  const code = (await host.getByTestId('room-code').textContent())!.trim();
  const guest = await openAs(browser, 'Bea');
  await guest.getByRole('tab', { name: 'Join' }).click();
  await guest.getByLabel('Room code').fill(code);
  await guest.getByRole('button', { name: 'Join room' }).click();
  const rules = guest.getByRole('region', { name: 'House rules' });
  await expect(rules.getByRole('listitem').filter({ hasText: 'Stack +2 and +4' })).toContainText('On');
});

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

test('the host copies a link that opens the join form with the room code', async ({ browser }) => {
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
  const host = await context.newPage();
  await host.goto('/');
  await host.getByLabel('Your name').fill('Ana');
  await host.getByRole('button', { name: 'Create a room' }).click();
  await host.getByRole('button', { name: 'Create room' }).click();
  const code = (await host.getByTestId('room-code').textContent())!.trim();

  await host.getByRole('button', { name: 'Copy link' }).click();
  await expect(host.getByRole('button', { name: 'Link copied' })).toBeVisible();
  const link = await host.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(new RegExp(`/\\?join=${code}$`));

  const guest = await (await browser.newContext()).newPage();
  await guest.goto(link);
  await expect(guest.getByRole('tab', { name: 'Join' })).toHaveAttribute('aria-selected', 'true');
  await expect(guest.getByLabel('Room code')).toHaveValue(code);
  await expect(guest).toHaveURL(/\/$/);
});

test('the Add bot button stays put as seats fill up', async ({ browser }) => {
  const { host } = await createAndJoin(browser);
  const addBot = host.getByRole('button', { name: 'Add bot' });
  await expect(host.getByRole('listitem').filter({ hasText: 'Bea' })).toBeVisible();
  const before = await addBot.boundingBox();
  await addBot.click();
  await addBot.click();
  await expect(host.getByRole('list', { name: 'Players' }).getByRole('listitem')).toHaveCount(4);
  expect(await addBot.boundingBox()).toEqual(before);
});

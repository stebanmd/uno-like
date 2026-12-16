import type { Browser, Page } from '@playwright/test';

export async function openAs(browser: Browser, name: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto('/');
  await page.getByLabel('Your name').fill(name);
  return page;
}

export async function createAndJoin(browser: Browser): Promise<{ host: Page; guest: Page }> {
  const host = await openAs(browser, 'Ana');
  await host.getByRole('button', { name: 'Create a room' }).click();
  await host.getByRole('button', { name: 'Create room' }).click();
  const code = (await host.getByTestId('room-code').textContent())!.trim();
  const guest = await openAs(browser, 'Bea');
  await guest.getByRole('tab', { name: 'Join' }).click();
  await guest.getByLabel('Room code').fill(code);
  await guest.getByRole('button', { name: 'Join room' }).click();
  return { host, guest };
}

export async function startRoom(browser: Browser): Promise<{ host: Page; guest: Page }> {
  const pages = await createAndJoin(browser);
  await pages.guest.getByRole('listitem').filter({ hasText: 'Bea' }).waitFor();
  await pages.host.getByRole('button', { name: 'Add bot' }).click();
  await pages.host.getByRole('button', { name: 'Add bot' }).click();
  await pages.host.getByRole('button', { name: 'Start game' }).click();
  return pages;
}

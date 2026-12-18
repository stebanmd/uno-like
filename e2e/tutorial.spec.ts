import { expect, test } from '@playwright/test';

test('a tutorial example plays the table in a frame that never opens a socket', async ({ page }) => {
  const frameSockets: string[] = [];
  page.on('request', request => {
    if (request.url().includes('/socket.io/') && request.frame() !== page.mainFrame()) frameSockets.push(request.url());
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'How to play' }).click();
  await page.getByRole('button', { name: 'See an example: +2' }).click();

  const table = page.frameLocator('iframe[title="Example: +2"]');
  await expect(table.getByRole('button', { name: 'Leave' })).toBeVisible();
  await expect(table.getByText('Your turn')).toBeVisible({ timeout: 10000 });
  expect(frameSockets).toEqual([]);

  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
});

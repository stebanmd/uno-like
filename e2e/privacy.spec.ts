import { expect, test } from '@playwright/test';

test('the privacy notice stays dismissed until the data is cleared', async ({ page }) => {
  const notice = page.getByRole('region', { name: 'Privacy notice' });
  const name = page.getByLabel('Your name');
  await page.goto('/');
  await notice.getByRole('button', { name: 'OK' }).click();
  await page.evaluate(() => localStorage.setItem('lc.name', 'Ana'));
  await page.reload();
  await expect(name).toHaveValue('Ana');
  await expect(notice).toBeHidden();

  await page.getByRole('button', { name: 'Privacy' }).click();
  await page.getByRole('button', { name: 'Clear my data' }).click();
  await page.getByRole('button', { name: 'Yes, erase it' }).click();
  await expect(notice).toBeVisible();
  await expect(name).toHaveValue('');
});

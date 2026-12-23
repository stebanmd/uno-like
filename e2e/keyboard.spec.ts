import { expect, test } from '@playwright/test';

test('a solo game can be set up and left with the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Your name').fill('Ana');
  await page.getByRole('button', { name: 'Play solo' }).click();
  const help = page.getByRole('dialog', { name: 'How house rules work' });
  await page.keyboard.press('h');
  await expect(help).toBeVisible();
  await page.keyboard.press('h');
  await expect(help).toHaveCount(0);
  const rules = page.getByRole('switch');
  await page.keyboard.press('ArrowRight');
  await expect(rules.nth(0)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(rules.nth(1)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(rules.nth(2)).not.toBeFocused();
  await page.keyboard.press('Escape');
  await page.getByLabel('Your name').fill('Ana');
  await page.getByRole('button', { name: 'Play solo' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();

  const mute = page.getByRole('button', { name: 'Mute sound' });
  await page.keyboard.press('m');
  await expect(mute).toHaveAttribute('aria-pressed', 'true');

  const hidden = page.locator('html[data-hide-keys]');
  await page.keyboard.press('Control');
  await expect(hidden).toHaveCount(1);
  await page.keyboard.press('Control+m');
  await expect(hidden).toHaveCount(1);
  await page.keyboard.press('Control');
  await expect(hidden).toHaveCount(0);

  const houseRules = page.getByRole('dialog', { name: 'House rules' });
  await page.keyboard.press('h');
  await expect(houseRules).toBeVisible();
  await page.keyboard.press('h');
  await expect(houseRules).toBeHidden();

  const confirm = page.getByRole('dialog', { name: 'Leave the game?' });
  await page.keyboard.press('Escape');
  await expect(confirm).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(confirm).toHaveCount(0);
  await page.keyboard.press('Escape');
  await confirm.getByRole('button', { name: 'Leave game' }).click();
  await expect(page.getByRole('button', { name: 'Play solo' })).toBeVisible();
});

test('a turn can be played with the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Your name').fill('Ana');
  await page.getByRole('button', { name: 'Play solo' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  const deck = page.getByRole('button', { name: /^Draw/ });
  await expect(deck).toBeEnabled({ timeout: 45000 });
  const seen = page.getByTestId('hand').getByRole('button');
  const first = page.getByTestId('hand').locator('button:enabled').first();
  if (await first.count()) await expect(first).toBeFocused();
  const before = await seen.count();
  await page.keyboard.press('Shift+Tab');
  await expect(seen).toHaveCount(before);
  await page.keyboard.press('Meta+Shift');
  await expect(deck).toBeEnabled();
  await page.keyboard.press('Shift');
  await expect(deck).toBeDisabled();
});

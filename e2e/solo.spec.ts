import { expect, test } from '@playwright/test';

test('a solo game deals 7 cards and lets you play or draw', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Your name').fill('Ana');
  await page.getByRole('button', { name: 'Play solo' }).click();

  const handCards = page.getByTestId('hand').getByRole('button');
  await expect(handCards).toHaveCount(7);

  const draw = page.getByRole('button', { name: 'Draw a card' });
  await expect(draw).toBeEnabled({ timeout: 20000 });
  const before = await handCards.count();
  const playable = page.getByTestId('hand').getByRole('button', { disabled: false });
  if ((await playable.count()) > 0) {
    const label = (await playable.first().getAttribute('aria-label')) ?? '';
    await playable.first().click();
    if (label.startsWith('wild')) await page.getByRole('dialog').getByRole('button', { name: 'Red' }).click();
  } else {
    await draw.click();
  }
  await expect.poll(() => handCards.count()).not.toBe(before);

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(draw).toBeInViewport();
});

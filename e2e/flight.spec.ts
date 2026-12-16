import { expect, test, type Page } from '@playwright/test';
import { openAs } from './helpers';

async function playACard(page: Page): Promise<string> {
  const hand = page.getByTestId('hand');
  const draw = page.getByRole('button', { name: 'Draw a card' });
  for (let turn = 0; turn < 6; turn++) {
    await expect(draw).toBeEnabled({ timeout: 30000 });
    let playable = hand.getByRole('button', { disabled: false });
    if ((await playable.count()) === 0) {
      const held = await hand.getByRole('button').count();
      await draw.click();
      await expect(hand.getByRole('button')).toHaveCount(held + 1);
      playable = hand.getByRole('button', { disabled: false });
    }
    if ((await playable.count()) > 0) {
      const label = (await playable.first().getAttribute('aria-label'))!;
      await playable.first().click();
      if (label.startsWith('wild')) await page.getByRole('dialog').getByRole('button', { name: 'Red' }).click();
      return label;
    }
    const keep = page.getByRole('button', { name: 'Keep card' });
    if (await keep.isVisible()) await keep.click();
    await expect(draw).toBeDisabled();
  }
  throw new Error('never had a card to play');
}

async function soloGame(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Play solo' }).click();
  await expect(page.getByTestId('hand')).toBeVisible();
}

test('your played card lands on the pile', async ({ browser }) => {
  const page = await openAs(browser, 'Ana');
  await soloGame(page);
  const label = await playACard(page);
  await expect(page.getByTestId('discard')).toHaveAttribute('aria-label', `Discard pile: ${label}`);
});

test('reduced motion shows the card at once', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');
  await page.getByLabel('Your name').fill('Ana');
  await soloGame(page);
  const label = await playACard(page);
  await expect(page.getByTestId('discard')).toHaveAttribute('aria-label', `Discard pile: ${label}`, { timeout: 200 });
});

test('drawing flies a card back to your hand', async ({ browser }) => {
  const page = await openAs(browser, 'Ana');
  await soloGame(page);
  const draw = page.getByRole('button', { name: 'Draw a card' });
  await expect(draw).toBeEnabled({ timeout: 30000 });
  await draw.click();
  await expect(page.getByTestId('draw-flight').first()).toBeAttached({ timeout: 1000 });
});

test('reduced motion draws without a flight', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');
  await page.getByLabel('Your name').fill('Ana');
  await soloGame(page);
  const draw = page.getByRole('button', { name: 'Draw a card' });
  await expect(draw).toBeEnabled({ timeout: 30000 });
  const hand = page.getByTestId('hand').getByRole('button');
  const before = await hand.count();
  await draw.click();
  await expect(hand).toHaveCount(before + 1);
  await expect(page.getByTestId('draw-flight')).toHaveCount(0);
});

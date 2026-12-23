import { expect, test, type WebSocketRoute } from '@playwright/test';
import { createAndJoin, openAs, startRoom } from './helpers';

test('says it is reconnecting while the connection is down', async ({ browser }) => {
  const { host } = await startRoom(browser);
  await expect(host.getByTestId('hand')).toBeVisible();
  const page = await (await browser.newContext()).newPage();
  let down = false;
  const sockets: WebSocketRoute[] = [];
  await page.route('**/socket.io/**', route => (down ? route.abort() : route.continue()));
  await page.routeWebSocket(/socket\.io/, socket => {
    socket.connectToServer();
    sockets.push(socket);
  });
  await page.goto('/');
  await page.getByLabel('Your name').fill('Cid');
  await page.getByRole('button', { name: 'Create a room' }).click();
  await page.getByRole('button', { name: 'Create room' }).click();
  await expect(page.getByTestId('room-code')).toBeVisible();
  await page.waitForTimeout(500);

  down = true;
  await sockets.at(-1)!.close();
  await expect(page.getByText('Reconnecting…')).toBeVisible();
  down = false;
  await expect(page.getByText('Reconnecting…')).toBeHidden();
});

test('an invite link wins over the last room', async ({ browser }) => {
  const { host } = await createAndJoin(browser);
  const invite = (await host.getByTestId('room-code').textContent())!.trim();
  const page = await openAs(browser, 'Cid');
  await page.getByRole('button', { name: 'Create a room' }).click();
  await page.getByRole('button', { name: 'Create room' }).click();
  await expect(page.getByTestId('room-code')).not.toHaveText(invite);

  await page.goto(`/?join=${invite}`);
  await expect(page.getByLabel('Room code')).toHaveValue(invite);
  await page.waitForTimeout(500);
  await expect(page.getByTestId('room-code')).toBeHidden();
});

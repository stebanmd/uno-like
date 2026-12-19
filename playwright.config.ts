import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 60000,
  expect: { timeout: 15000 },
  use: { baseURL: 'http://localhost:3100' },
  webServer: {
    command: 'pnpm build && pnpm start',
    url: 'http://localhost:3100',
    env: {
      PORT: '3100',
      LASTCARD_TURN_MS: '2000',
      LASTCARD_COUNTDOWN_MS: '800',
      LASTCARD_ROOM_REQUESTS_PER_MINUTE: '1000',
      LASTCARD_LOG_DIR: resolve('test-results/logs'),
    },
    reuseExistingServer: false,
    timeout: 120000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /solo/ },
  ],
});

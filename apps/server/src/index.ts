import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { BOT_DELAY_MS, COUNTDOWN_MS } from '@lastcard/shared';
import { createAppServer } from './server';

const port = Number(process.env.PORT) || 3000;
const turnMs = Number(process.env.LASTCARD_TURN_MS) || 15_000;
const countdownMs = process.env.LASTCARD_COUNTDOWN_MS === undefined ? COUNTDOWN_MS : Number(process.env.LASTCARD_COUNTDOWN_MS);
const roomRequestsPerMinute = Number(process.env.LASTCARD_ROOM_REQUESTS_PER_MINUTE) || undefined;
const staticDir = fileURLToPath(new URL('../../web/dist', import.meta.url));
const logDir = process.env.LASTCARD_LOG_DIR || fileURLToPath(new URL('../../../logs', import.meta.url));

const { httpServer } = createAppServer({ turnMs, botDelayMs: BOT_DELAY_MS, countdownMs, roomRequestsPerMinute, staticDir, logDir });

httpServer.listen(port, '0.0.0.0', () => {
  console.log('Last Card is running. Open one of these on any device on your network:');
  for (const addresses of Object.values(networkInterfaces())) {
    for (const a of addresses ?? []) if (a.family === 'IPv4') console.log(`  http://${a.address}:${port}`);
  }
});

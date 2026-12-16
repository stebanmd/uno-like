import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createAppServer } from './server';

const port = Number(process.env.PORT) || 3000;
const turnMs = Number(process.env.LASTCARD_TURN_MS) || 15_000;
const staticDir = fileURLToPath(new URL('../../web/dist', import.meta.url));
const logDir = process.env.LASTCARD_LOG_DIR || fileURLToPath(new URL('../../../logs', import.meta.url));

const { httpServer } = createAppServer({ turnMs, botDelayMs: [2000, 2800], staticDir, logDir });

httpServer.listen(port, '0.0.0.0', () => {
  console.log('Last Card is running. Open one of these on any device on your network:');
  for (const addresses of Object.values(networkInterfaces())) {
    for (const a of addresses ?? []) if (a.family === 'IPv4') console.log(`  http://${a.address}:${port}`);
  }
});

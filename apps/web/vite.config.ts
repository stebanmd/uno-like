import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: { host: true, proxy: { '/socket.io': { target: 'http://localhost:3000', ws: true } } },
  test: { globals: true },
});

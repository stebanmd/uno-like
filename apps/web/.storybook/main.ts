import type { StorybookConfig } from '@storybook/react-vite';
import { fileURLToPath } from 'node:url';
import { mergeConfig } from 'vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-vitest'],
  staticDirs: ['../public'],
  typescript: { reactDocgen: false },
  viteFinal: viteConfig =>
    mergeConfig(viteConfig, {
      resolve: { alias: [{ find: /^\.{1,2}\/(.*\/)?socket$/, replacement: fileURLToPath(new URL('./socketStub.ts', import.meta.url)) }] },
    }),
};

export default config;

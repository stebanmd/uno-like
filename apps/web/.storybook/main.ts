import type { StorybookConfig } from '@storybook/react-vite';
import { fileURLToPath } from 'node:url';
import { mergeConfig } from 'vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-vitest'],
  staticDirs: ['../public'],
  storySorts: [
    {
      order: [
        'Scenarios',
        ['Game start', 'Your actions', 'Bots actions'],
        'Sounds',
        'Cards',
        'Landing',
        'Your Record',
        'Privacy',
        'How to play',
        'Setup',
        'Lobby',
        'Game',
        ['Hands', 'Change colors', 'Seats', 'Table', 'House Rules', 'End game', 'Effects'],
        'Others',
      ],
    },
  ],
  typescript: { reactDocgen: false },
  viteFinal: viteConfig =>
    mergeConfig(viteConfig, {
      resolve: { alias: [{ find: /^\.{1,2}\/(.*\/)?socket$/, replacement: fileURLToPath(new URL('./socketStub.ts', import.meta.url)) }] },
    }),
};

export default config;

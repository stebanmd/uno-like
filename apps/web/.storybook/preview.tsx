import type { Preview } from '@storybook/react-vite';
import { unlockAudio } from '../src/audio/engine';
import '../src/index.css';

for (const event of ['pointerdown', 'pointerup', 'keydown']) addEventListener(event, unlockAudio);

const preview: Preview = {
  parameters: { layout: 'fullscreen' },
};

export default preview;

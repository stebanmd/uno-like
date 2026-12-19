import type { Meta, StoryObj } from '@storybook/react-vite';
import { SocialPreview } from './SocialPreview';

const meta = { title: 'Social preview', component: SocialPreview, parameters: { layout: 'fullscreen' } } satisfies Meta<
  typeof SocialPreview
>;
export default meta;

export const LinkPreviewImage: StoryObj<typeof meta> = {};

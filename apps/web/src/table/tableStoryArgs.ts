import { fn } from 'storybook/test';
import { makeRoom } from '../tutorial/fixtures';

export const tableStoryArgs = {
  room: makeRoom(),
  actions: { move: fn(), start: fn(), resume: fn() },
  muted: true,
  onToggleMute: fn(),
  onLeave: fn(),
};

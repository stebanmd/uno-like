import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { scheduleTaps } from './taps';

const clicked: string[] = [];

beforeEach(() => {
  vi.useFakeTimers();
  clicked.length = 0;
  vi.stubGlobal('document', {
    querySelector: (selector: string) => ({ dataset: {}, click: () => clicked.push(selector), dispatchEvent: () => true }),
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const taps = [
  { step: 0, at: 100, label: 'Catch' },
  { step: 1, at: 200, label: 'Blue' },
];

it('presses only the taps of the current step, when their time comes', () => {
  scheduleTaps(taps, 0);
  vi.advanceTimersByTime(99);
  expect(clicked).toEqual([]);
  vi.advanceTimersByTime(1);
  expect(clicked).toEqual(['[aria-label="Catch"]']);
  vi.advanceTimersByTime(1000);
  expect(clicked).toHaveLength(1);
});

it('presses nothing once cancelled', () => {
  scheduleTaps(taps, 0)();
  vi.advanceTimersByTime(1000);
  expect(clicked).toEqual([]);
});

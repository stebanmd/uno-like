import { loopSeconds, midiToHz, notesInWindow, TUNE } from './tune';

it('loops in exactly 32 beats at 110 bpm', () => expect(loopSeconds(TUNE)).toBeCloseTo((32 * 60) / 110));

it('returns every note once per loop', () => {
  const L = loopSeconds(TUNE);
  expect(notesInWindow(TUNE, 0, L)).toHaveLength(TUNE.notes.length);
  const second = notesInWindow(TUNE, L, 2 * L);
  expect(second).toHaveLength(TUNE.notes.length);
  expect(Math.min(...second.map(n => n.time))).toBeGreaterThanOrEqual(L);
});

it('loses nothing when a window is split', () => {
  const L = loopSeconds(TUNE);
  const whole = notesInWindow(TUNE, 0.3, L + 0.3);
  const split = [...notesInWindow(TUNE, 0.3, L / 2), ...notesInWindow(TUNE, L / 2, L + 0.3)];
  expect(split).toEqual(whole);
});

it('keeps every note inside the loop', () => {
  for (const n of TUNE.notes) expect(n.beat + n.length).toBeLessThanOrEqual(TUNE.beats);
});

it('converts A4 to 440 Hz', () => expect(midiToHz(69)).toBe(440));

import { loadRules, saveRules } from './rules';

let store: Map<string, string>;
beforeEach(() => {
  store = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  });
});
afterEach(() => vi.unstubAllGlobals());

it('uses the standard rules the first time', () => expect(loadRules()).toEqual({ stacking: false }));

it('remembers the rules chosen for the last game', () => {
  saveRules({ stacking: true });
  expect(loadRules()).toEqual({ stacking: true });
});

it('falls back to the standard rules when the saved value is broken', () => {
  store.set('lc.rules', '{oops');
  expect(loadRules()).toEqual({ stacking: false });
  store.set('lc.rules', 'null');
  expect(loadRules()).toEqual({ stacking: false });
});

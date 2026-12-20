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

it('uses the standard rules the first time', () =>
  expect(loadRules()).toEqual({
    stacking: false,
    drawUntilMatch: false,
    jumpIn: false,
    challenge: false,
    swapTwist: false,
    chaoticCards: false,
  }));

it('remembers the rules chosen for the last game', () => {
  saveRules({ stacking: true, drawUntilMatch: false, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false });
  expect(loadRules()).toEqual({
    stacking: true,
    drawUntilMatch: false,
    jumpIn: false,
    challenge: false,
    swapTwist: false,
    chaoticCards: false,
  });
});

it('remembers the draw until you match rule', () => {
  saveRules({ stacking: false, drawUntilMatch: true, jumpIn: false, challenge: false, swapTwist: false, chaoticCards: false });
  expect(loadRules()).toEqual({
    stacking: false,
    drawUntilMatch: true,
    jumpIn: false,
    challenge: false,
    swapTwist: false,
    chaoticCards: false,
  });
});

it('falls back to the standard rules when the saved value is broken', () => {
  store.set('lc.rules', '{oops');
  expect(loadRules()).toEqual({
    stacking: false,
    drawUntilMatch: false,
    jumpIn: false,
    challenge: false,
    swapTwist: false,
    chaoticCards: false,
  });
  store.set('lc.rules', 'null');
  expect(loadRules()).toEqual({
    stacking: false,
    drawUntilMatch: false,
    jumpIn: false,
    challenge: false,
    swapTwist: false,
    chaoticCards: false,
  });
});

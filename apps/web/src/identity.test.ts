import { newPlayerId } from './identity';

afterEach(() => vi.unstubAllGlobals());

it('makes a player id without crypto.randomUUID', () => {
  vi.stubGlobal('crypto', { getRandomValues: globalThis.crypto.getRandomValues.bind(globalThis.crypto) });
  expect(newPlayerId()).toMatch(/^[0-9a-f]{32}$/);
});

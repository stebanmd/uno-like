import { forgetRoomWhenInvitedElsewhere } from './invite';

afterEach(() => vi.unstubAllGlobals());

it.each([
  ['', true],
  ['?join=abcd', true],
  ['?join=WXYZ', false],
  ['?join=AB', true],
])('with %j keeps the saved room: %s', (search, kept) => {
  const removeItem = vi.fn();
  vi.stubGlobal('location', { search });
  vi.stubGlobal('localStorage', { getItem: () => 'ABCD', removeItem });
  forgetRoomWhenInvitedElsewhere();
  expect(removeItem.mock.calls.length === 0).toBe(kept);
});

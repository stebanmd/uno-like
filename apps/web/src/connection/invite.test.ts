import { forgetRoomWhenInvitedElsewhere } from './invite';

afterEach(() => vi.unstubAllGlobals());

it.each([
  ['', true, true],
  ['?join=abcd', true, false],
  ['?join=WXYZ', false, false],
  ['?join=AB', true, true],
])('with %j keeps the saved room: %s, and the solo game: %s', (search, roomKept, soloKept) => {
  const removeItem = vi.fn();
  const removeSolo = vi.fn();
  vi.stubGlobal('sessionStorage', { removeItem: removeSolo });
  vi.stubGlobal('location', { search });
  vi.stubGlobal('localStorage', { getItem: () => 'ABCD', removeItem });
  forgetRoomWhenInvitedElsewhere();
  expect(removeItem.mock.calls.length === 0).toBe(roomKept);
  expect(removeSolo.mock.calls.length === 0).toBe(soloKept);
});

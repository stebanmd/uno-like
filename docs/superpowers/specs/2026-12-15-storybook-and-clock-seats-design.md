# Storybook and clock seats — design

## Intent

Checking a win screen, a skip hold or a "+4" today means playing until the moment happens. Storybook gives every component and every animated moment a page of its own, replayable at will, and runs them as tests so they don't silently break. The seat layout moves to clock positions around the table so it reads like players sitting at a real table.

## Goals

- See each component in each state without a server or a game.
- Step through game moments (skip, catch, +4, win, loss) one update at a time, with the same animations and sounds as the real game.
- Every story renders in a real browser as part of `pnpm test`; key moments assert their outcome.
- Opponents sit at clock positions on wide screens.

## Non-goals

- No visual-regression screenshots, no Chromatic, no published Storybook.
- No changes to game rules or server.

## Approaches

- **Storybook 11 (`@storybook/react-vite`) with `@storybook/addon-vitest` (picked).** The user asked for Storybook and for the stories to run as tests. Storybook 11 supports Vite 8, React 19 and Vitest 5; the browser runner uses the Playwright Chromium already installed for e2e.
- **Ladle / a dev-only playground page.** Rejected: the user asked for Storybook, and neither runs stories as tests.
- **Stories only, tests later.** Rejected by the user.

## Storybook

- Lives in `apps/web` (`.storybook/`, `src/**/*.stories.tsx`). `pnpm storybook` starts it; `pnpm build-storybook` builds it. It serves `apps/web/public` so the sound clips and favicon load.
- **No server.** In Storybook the `./socket` module is replaced by a stand-in whose `on`/`off`/`emit`/`disconnect` do nothing and whose `leaveRoom` does nothing, so components that import it render without a connection.
- **Fixtures.** One helper builds a `RoomView`/`GameView` from small overrides (seats, hand, top card, turn, last action, winner). Stories and scenarios use it instead of hand-written objects.
- **Component stories:**
  - Card: every kind and colour, face down.
  - Hand: your turn with some playable cards, not your turn.
  - ColorPicker, ColourReveal, SkipPulse, ShoutBalloon ("1", "!", "+2", "+4").
  - RoundOver: you win (host / guest), someone else wins.
  - Table: 4, 5 and 6 players; your turn; someone else's turn; Catch! available; LAST CARD! available.
- **Scenario stories.** A wrapper renders the real `Table` plus the real sound hook and feeds it a scripted list of room updates. "Next" sends the next update, "Restart" goes back to the first. Scenarios:
  - a bot plays a skip and you are next (hold, then your turn);
  - you forget Last Card and a bot catches you ("!" balloon, "+2", two cards fly to you);
  - a bot plays a +4 on another bot ("+4", four cards fly, colour reveal);
  - a bot calls Last Card ("1" balloon);
  - you win (confetti, fanfare);
  - you lose (defeat window, clip).
  Sounds play once the page has been clicked, as in the game.

## Tests

- `pnpm --filter @lastcard/web test` runs two Vitest projects: the existing unit tests (unchanged) and every story in headless Chromium. A story that throws while rendering fails the run.
- Play functions assert the key outcomes, for example:
  - RoundOver win shows "You win!", loss shows "Better luck next time…";
  - ColorPicker hover names the colour in the centre;
  - the skip scenario reads "Bot 3 is skipped" after "Next" and "Your turn" once the hold ends;
  - the catch scenario shows the "!" balloon and leaves you with two more cards.

## Clock seats

- With you at 6 o'clock, opponents sit, in play order from your left, on an ellipse around the table centre, at fixed clock hours:
  - 3 opponents: 9, 12, 3;
  - 4 opponents: 9, about 10:30, about 1:30, 3;
  - 5 opponents: 9, about 10:30, 12, about 1:30, 3.
- 9 and 3 sit level with the middle of the table, not low near your area. The exact ellipse size is tuned by eye in the 4/5/6-player stories.
- On phones the opponents stay in a row along the top, wrapping to two rows when they don't fit.
- The position function is pure and unit-tested.

## Left to the builder

File split, fixture helper shape, exact ellipse radii, the play-function details, and Storybook addons beyond the Vitest one (none planned).

# Last Card

Read README.md first: rules, scripts, environment, play logs and layout live there. This file adds what you need to change the game safely.

## Architecture

- `packages/shared` — types (`Move`, `Rules`, `GameView`, `RoomView`, `LastAction`) and timing constants (`timing.ts`) used by both apps.
- `packages/engine` — the game itself, run by the server for rooms and by the web app for solo (`apps/web/src/connection/soloGame.ts`), so it uses no Node or DOM-only APIs.
- `packages/engine/src/engine` — pure rules engine. `createGame`, `legalMoves`, `applyMove` (returns a `structuredClone`, never mutates), `gameViewFor`. No timers, no I/O.
- `packages/engine/src/room.ts` — everything with time: bot delays, turn timer, catch timer, jump-in window, forced draw, play log events. `schedule()` reschedules every timer after each change.
- `packages/engine/src/bot.ts` — `chooseMove` for a bot's own turn. Out-of-turn bot actions (catch, jump in) are scheduled in `room.ts`.
- `apps/server/src/validate.ts` — the trust boundary for socket payloads (`isMove`, `parseHello`).
- `apps/web` — renders the views the server sends. Animations come from diffing consecutive views (`table/tableEvents.ts`, `useTableAnimations.ts`), keyed on `lastAction` and the top card id, so a new kind of play should still record `lastAction.move = 'play'`. A card that leaves the top card as it was (TNT, Trap) is told apart by comparing `lastAction` with the previous one, and carries what the client must animate in `lastAction` (`blast`, `sprung`).

In rooms the server is authoritative and the client only sends moves. Solo runs the same `Room` in the browser and never touches the server.

## Adding a house rule

Before writing any code, ask the user, and wait for the answers:

1. **How the rule works**, with examples, including how it combines with the rules already on.
2. **The icon for the rule tile:** what it shows. Make a mock first and get it approved.
3. **Sound effects:** whether the rule needs one, and when it plays. Offer a mock with a few options to listen to.

Then follow an existing rule through each step: `stacking`, `drawUntilMatch` or `jumpIn` for a rule that changes play, `challenge` for a new move and a corner button, `swapTwist` for new cards and a control on the seats, `chaoticCards` for cards that skip the discard pile or change every draw.

1. **Shared:** add the flag to `Rules`, `DEFAULT_RULES` and `parseRules` in `packages/shared/src/index.ts`. Add any new `Move`, `GameView` or `RoomView` field there, and any timing constant in `timing.ts`.
2. **Engine:** add the flag to `GameState` and copy it in `createGame`, then change `legalMoves` and `applyMove` in `engine/game.ts`. A solo game is saved in the browser to survive a reload, so bump `SAVE_VERSION` in `apps/web/src/connection/soloGame.ts` when the shape of `GameState` or of a seat changes. Add the default to `makeState` in `engine/testUtils.ts`, and expose new data in `engine/view.ts`.
3. **Validation:** a new move type, or a new field on a move, needs a check in `isMove` (`validate.ts`). `sameMove` in `game.ts` must compare the new field too, or any value passes.
   - **New cards:** add the kind to `CardKind`, then to `createDeck` (only when the rule is on), `GLYPHS` in `cards/Card.tsx`, `KIND_LABELS` in `cards/cardLabel.ts`, `SPECIAL_ORDER` in `table/Hand.tsx` and the `AllKinds` card story.
4. **Room:** add timers in `room.ts` and clear them in `clearTimers`. If the rule changes when cards are drawn, update `cardsGiven`/`handGrowthOwed`, which drive the animation delay and the `deckEmpty` log event. A new kind of draw must call `springTrap` once, as every draw in `game.ts` does. If moves should be told apart in the play log, add a field to the `move` record.
5. **Bots:** teach `chooseMove` or the room's bot scheduling.
6. **Web:** add a `HOUSE_RULES` entry in `setup/rules.ts` (key, name, label, description) and an icon in `RULE_ICONS` (`setup/RuleIcons.tsx` and its CSS module). Add UI in `table/` if players need a new control; give it an `aria-keyshortcuts` key (handled by `keyboard/useShortcuts.ts`, also list it there and in How to play).
7. **Fixtures:** every `Rules` literal must gain the new key. `grep -rn "drawUntilMatch:" apps packages` lists them, across engine tests, server tests, web tests and stories. New `GameView`/`RoomView` fields also go in `apps/web/src/tutorial/fixtures.ts` and `apps/web/src/stats.test.ts`.
8. **Tests:** add an engine test file `engine/<rule>.test.ts`, timer tests in `room.play.test.ts` (fake timers), and a Storybook story with a `play` function for any new control.
9. **Sound:** if the rule has one, follow "Sound" below.

## Stored data

Everything the browser saves goes through a `load`/`save` helper with an `lc.` key, and the Privacy screen (`privacy/PrivacyScreen.tsx`) lists it in plain words. Update that list when you store something new, in the browser or on the server.

## Sound

Every sound is synthesized with the Web Audio API in `apps/web/src/audio/engine.ts`, except four clips in `apps/web/public/sounds` (`no.mp3` for skip, `defeat.mp3`, `trap-set.mp3`, `trap-snap.mp3`).

- **Engine:** `unlockAudio()` builds one `AudioContext` on the first user gesture, with a master gain for mute and separate `music` and `sfx` buses. Small helpers (`tone`, `envelope`, `noiseThrough`) build each effect, and `playSfx(kind, delayMs, durationMs)` schedules one on the context clock. A sound that may need to stop early keeps a handle to it: `stopDefeat` stops the clip, `stopJumpIn` disconnects the riser's own `GainNode`.
- **When sounds play:** `turnSound(prev, next)` in `audio/turnSound.ts` is a pure function. It compares two consecutive `RoomView`s and returns cues (`{ sfx, delayMs, durationMs? }`), timed with `timeline()` from `packages/shared/src/timing.ts` so they line up with the animations. `useSound` (in `App.tsx`) plays the cues on every new view, stops sounds whose moment has passed, and drives the background music (`audio/tune.ts`).
- **Adding a sound:** add its name to the `Sfx` union, its synthesis and branch in `playSfx`, the cue in `turnSound` with a test in `turnSound.test.ts`, and a story in `audio/Sounds.stories.tsx` so it can be heard in Storybook.

## Checks

Run `pnpm format`, `pnpm typecheck`, `pnpm lint` and `pnpm test`. `pnpm test` also renders every Storybook story in headless Chromium, so a story with an error fails the suite.

## Storybook

The sidebar tree is `storybook.md`: a story's `title` and `name` follow it, and `storySorts` in `.storybook/main.ts` sets the order. Stories inside one file show in export order. A story that only guards a behaviour and is not in that tree gets `tags: ['!dev']`, which hides it from the sidebar but keeps it in `pnpm test`.

## Testing gotchas

- Room tests use fake timers. A room rng of `() => 0` makes `createGame`'s reshuffle loop never end. Apply a fixed roll only after `room.start()`, as `jumpInRoom` does in `room.play.test.ts`.
- Engine states are cloned, so compare cards with `toContainEqual`/`toEqual`, not `toContain`.
- Story export names must be unique per file. Storybook fails on a duplicate `const`.
- Engine tests need a top card that matches what you play. Set `color` and `discard` in `makeState`.
- `catchable` is a list: every seat that owes a Last card call. A catch hits the first one that isn't the catcher.

## Web gotchas

- The server sends a view only when something changes, never on a clock. `room.turnMsLeft` is the time left when the view arrived, so turn the time into a deadline on arrival (as the auto-swap in `Table.tsx` does) before timing anything against it.
- The opponents' section has `pointer-events: none`. A control inside a seat needs `pointer-events: auto`.

## Playing a live test match

- **Servers:** the user's dev setup (`pnpm dev`) serves the web app on http://localhost:5173 and the socket server on 3000. A room invite looks like `http://localhost:5173/?join=CODE`.
- **Port 3200:** the `last-card` entry in `.claude/launch.json` runs `pnpm start` on 3200, which serves the built `apps/web/dist`. Run `pnpm build` first or you test an old build.
- **Autoplayer:** `scripts/autoplayer.js` plays a seat in the browser. Paste the file into the page, then call `autoplayer.start({ jumpDelayMs: [400, 1700], playDelayMs: 1500 })`. Read `autoplayer.log` for its actions and toasts, and call `autoplayer.stop()` when done. It jumps in after a human-like delay, calls Last Card and catch, picks a colour or a seat to swap with, plays the drawn card, or draws.
- **Play log:** rooms only, solo games are not logged. Check the round in `logs/<UTC date>/<time>_<CODE>.jsonl`. Each `move` has `name`, `move`, `card`, `color`, `counts` and `next`, plus `jumpIn: true` for jump-ins, `target` for catches, challenges and Swaps, `blast` for a TNT and `sprung` for whoever fell in a trap.

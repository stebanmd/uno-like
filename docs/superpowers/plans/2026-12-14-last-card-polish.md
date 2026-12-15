# Last Card Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add synthesized background music, turn sounds with mute, card back C, start screen C, and a card-flight animation, all frontend-only.

**Architecture:** New `apps/web/src/audio/` module:
- pure tune data and a time-window scheduler (`tune.ts`);
- a pure turn-sound decision (`turnSound.ts`);
- a Web Audio engine (`engine.ts`);
- a `useSound` hook wired into `App`.

A pure `playToAnimate` decision (`flight.ts`) drives a `FlyingCard` overlay in `Table`. The card back and the start screen are a CSS and markup rewrite. The server is untouched.

**Tech Stack:** React 19, Web Audio API, Web Animations API, Vitest, Playwright (Chromium).

**Spec:** `docs/superpowers/specs/2026-12-14-last-card-polish-design.md` (builds on `docs/superpowers/specs/2026-12-14-last-card-design.md`)

## Global Constraints

- **No `git add`, `git commit` or `git push`.** The user handles version control.
- **No code comments.**
- **No new dependencies.** Only Web Audio and the Web Animations API.
- **No server or rule changes.** `apps/server` and `packages/shared` stay as they are.
- `localStorage` key for mute: `lc.muted` (`'1'` muted, absent otherwise).
- Music: original, about 110 BPM, 8 bars (32 beats), seamless loop. Fades out over about 1 s.
- Flight: about 350 ms, slight rotation. Skipped under `prefers-reduced-motion: reduce`. Floating start-screen cards don't drift under reduced motion either.
- No sound before the first user gesture. Music suspended while the tab is hidden.
- Card colours as before: red `#E5484D`, yellow `#F5B83D`, green `#30A46C`, blue `#3E63DD`.

## Review Focus

1. **Reload mid-game:** the client rejoins automatically, so `useSound` asks for music before any gesture. Nothing may throw or log an error. Music starts on the first tap. → Task 3 E2E checks the console.
2. **Muted from the start:** with `lc.muted` set, the first tap after load must not produce any sound blip. → Task 3: the engine reads the stored mute before creating gain nodes.
3. **A new play arriving mid-flight** (bots play about 1 s apart, a catch, a reconnect burst): the old flight ends at once and the pile is never left showing an older card. → Task 5 unit tests and E2E.
4. **Playing a wild:** the card flies before the colour is applied. The flight uses the card as it was played (`color: null`), and the pile shows it once it lands. → Task 5 unit test.
5. **Reduced motion:** no flight and no drift; the pile updates at once. → Task 5 E2E with `reducedMotion: 'reduce'`.

---

### Task 1: Turn-sound decision and mute preference

**Files:**
- Create: `apps/web/src/audio/turnSound.ts`
- Modify: `apps/web/src/identity.ts`
- Test: `apps/web/src/audio/turnSound.test.ts`

**Interfaces:**
- Produces:
  - `export type Sfx = 'tick' | 'yourTurn'`
  - `export function turnSound(prev: RoomView | null, next: RoomView): Sfx | null`
  - `identity.ts`: `loadMuted(): boolean`, `saveMuted(muted: boolean): void`

`turnSound` rules:
- `null` when `next.phase !== 'playing'` or `!next.game`.
- If `prev` has no game, or `prev.phase !== 'playing'` (the round is starting): `'yourTurn'` when `next.game.turn === next.you`, else `null`.
- Otherwise: `null` when `game.turn` is unchanged; `'yourTurn'` when it changed to `you`; `'tick'` when it changed to anyone else.

- [ ] **Step 1: Write failing tests.** Build a `view(turn, phase = 'playing', you = 0)` helper returning a minimal `RoomView` with a `GameView` (cast the unused fields). Assert:
  - `turnSound(view(3), view(0))` → `'yourTurn'`
  - `turnSound(view(0), view(1))` → `'tick'`
  - `turnSound(view(1), view(1))` → `null`
  - `turnSound(view(1), view(0, 'finished'))` → `null`
  - `turnSound(null, view(0))` → `'yourTurn'`
  - `turnSound(view(2, 'lobby'), view(1))` → `null`
  - `saveMuted(true)` then `loadMuted()` → `true`; `saveMuted(false)` → `false`. Stub `localStorage` with `vi.stubGlobal` and an in-memory `Map`.
- [ ] **Step 2: Run** `pnpm --filter @lastcard/web test` → FAIL (module missing).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.

---

### Task 2: Tune data and window scheduler

**Files:**
- Create: `apps/web/src/audio/tune.ts`
- Test: `apps/web/src/audio/tune.test.ts`

**Interfaces:**
- Produces:

```ts
export type Voice = 'bass' | 'chord' | 'lead' | 'hat';
export interface Note { voice: Voice; beat: number; length: number; midi: number }
export interface Tune { bpm: number; beats: number; notes: Note[] }
export interface ScheduledNote extends Note { time: number; duration: number }
export const TUNE: Tune;
export function loopSeconds(tune: Tune): number;
export function notesInWindow(tune: Tune, from: number, to: number): ScheduledNote[];
export function midiToHz(midi: number): number;
```

- `time` and `duration` are in seconds since the music started. The window is `[from, to)` and may span several loops.
- `TUNE` is an original 8-bar, 32-beat loop at 110 BPM:
  - an I–vi–IV–V style progression in a major key;
  - bass on beats;
  - chords as short stabs;
  - an 8th-note lead melody;
  - hats on off-beats.
- Hat `midi` is `0`.

- [ ] **Step 1: Write failing tests:**

```ts
it('loops in exactly 32 beats at 110 bpm', () => expect(loopSeconds(TUNE)).toBeCloseTo((32 * 60) / 110));
it('returns every note once per loop', () => {
  expect(notesInWindow(TUNE, 0, loopSeconds(TUNE))).toHaveLength(TUNE.notes.length);
  const second = notesInWindow(TUNE, loopSeconds(TUNE), 2 * loopSeconds(TUNE));
  expect(second).toHaveLength(TUNE.notes.length);
  expect(Math.min(...second.map(n => n.time))).toBeGreaterThanOrEqual(loopSeconds(TUNE));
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
```

- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `tune.ts`. The melody is yours to write; keep it original and light.
- [ ] **Step 4: Run** → PASS.

---

### Task 3: Audio engine, `useSound`, mute button

**Files:**
- Create: `apps/web/src/audio/engine.ts`, `apps/web/src/audio/useSound.ts`, `e2e/sound.spec.ts`
- Modify: `apps/web/src/App.tsx`, `apps/web/src/Table.tsx`, `apps/web/src/Table.module.css`

**Interfaces:**
- Consumes: `TUNE`, `notesInWindow`, `loopSeconds`, `midiToHz` (Task 2); `turnSound`, `Sfx`, `loadMuted`, `saveMuted` (Task 1).
- Produces:
  - `engine.ts`: `unlockAudio(): void`, `setMusicOn(on: boolean): void`, `playSfx(kind: Sfx): void`, `setMuted(muted: boolean): void`.
  - `useSound.ts`: `useSound(room: RoomView | null): { muted: boolean; toggleMuted: () => void }`.
  - `Table` receives `muted` and `onToggleMute` props.

Engine behaviour:
- No `AudioContext` exists until `unlockAudio()`. `main.tsx`/`App` registers `unlockAudio` on the first `pointerdown`/`keydown` on `window`.
- Before that, `setMusicOn` and `playSfx` only record the desired state, or are dropped (sfx). They never throw.
- On unlock: build master → music bus and sfx bus. Master gain starts at `loadMuted() ? 0 : 1`. Then resume, and start the music if it is wanted.
- Music scheduler: every 25 ms, schedule `notesInWindow(TUNE, scheduledUntil, now + 0.12)`. Each note gets its own oscillator (bass `triangle`, chord `square` at low gain, lead `square`), or a short filtered noise burst for hats.
- `setMusicOn(false)` ramps the music bus to 0 over 1 s, then stops scheduling.
- `tick`: one short sine blip. `yourTurn`: two rising notes.
- `useSound`:
  - music on iff `room?.phase === 'playing'` and `document.visibilityState === 'visible'`;
  - plays `turnSound(prev, room)` on each room change;
  - keeps `muted` in state, persisted through `saveMuted`, and pushed to `setMuted`.
- Mute button: on the table's top-right corner, `aria-label="Mute sound"`, `aria-pressed={muted}`, icon 🔊/🔇, 44 px.

- [ ] **Step 1: Write the failing E2E** `e2e/sound.spec.ts`:

```ts
test('mute is remembered across reloads', async ({ page }) => {
  /* play solo; getByRole('button', { name: 'Mute sound' }) has aria-pressed 'false'; click; 'true'; reload; still 'true' */
});
test('reloading mid-game logs no errors', async ({ page }) => {
  /* collect page.on('console') errors and page.on('pageerror'); play solo, wait for hand, reload, wait for hand, click the hand area; expect no errors */
});
```

- [ ] **Step 2: Run** `pnpm exec playwright test e2e/sound.spec.ts --project desktop` → FAIL (no mute button).
- [ ] **Step 3: Implement** `engine.ts`, `useSound.ts`, the mute button, and the wiring in `App`.
- [ ] **Step 4: Run** the spec, plus `pnpm --filter @lastcard/web test` and `pnpm typecheck` → PASS.
- [ ] **Step 5: Check in the browser pane.** After a tap, `AudioContext` reaches state `running`, with no console errors during a round. Tell the user the tune itself still needs a human listen.

---

### Task 4: Card back C and start screen C

**Files:**
- Modify: `apps/web/src/Card.tsx`, `apps/web/src/Card.module.css`, `apps/web/src/Landing.tsx`, `apps/web/src/index.css`, `e2e/helpers.ts`
- Create: `apps/web/src/Landing.module.css`

**Interfaces:**
- Consumes: the existing `Landing` props `onSolo`, `onCreate`, `onJoin`, unchanged.
- Produces: accessible names the E2E tests rely on.
  - Tabs `Play` and `Join` (`role="tab"`, `aria-selected`).
  - Textbox "Your name", shared by both tabs.
  - Play tab: buttons "Play solo" and "Create a room".
  - Join tab: textbox "Room code" and button "Join room".

Card back C (from the approved mockup in `.superpowers/brainstorm/31083-1797284214/content/back-and-start.html`, classes `.tiles`, `.badge`, `.fan`):
- navy `#101a3a`;
- two 45° tile gradients with sizes scaled from `--w`;
- a sheen;
- a centred round badge with a white ring, holding a fan of three mini cards (red, yellow, blue).

Start screen C (`.phone` C in the same mockup):
- felt background;
- four decorative glossy faces, `aria-hidden`, drifting slowly via a CSS keyframe that is turned off under `prefers-reduced-motion`;
- the gradient title;
- a frosted panel (`backdrop-filter: blur`) with a segmented tablist;
- the code input is wide, upper-case, with letter-spacing, `maxLength` 6, and accepts paste;
- on ≥ 768 px the decorative cards spread wider and the panel stays about 380 px.

- [ ] **Step 1: Update** `e2e/helpers.ts`:
  - `createAndJoin` clicks "Create a room".
  - The guest clicks tab "Join", fills "Room code", clicks "Join room".

  Run `pnpm e2e --project desktop` → FAIL (old landing).
- [ ] **Step 2: Implement** the card back and the start screen.
- [ ] **Step 3: Run** `pnpm e2e` → PASS (all existing specs, both projects).
- [ ] **Step 4: Check in the browser pane** at desktop and 375×812: the start screen, both tabs, and the draw-pile back at 72 px and 96 px.

---

### Task 5: Card flight animation

**Files:**
- Create: `apps/web/src/flight.ts`, `apps/web/src/FlyingCard.tsx`, `e2e/flight.spec.ts`
- Modify: `apps/web/src/Table.tsx`, `apps/web/src/Hand.tsx`, `apps/web/src/Table.module.css`
- Test: `apps/web/src/flight.test.ts`

**Interfaces:**
- Consumes: `GameView`, `Card`, `cardLabel`.
- Produces:
  - `flight.ts`:
    - `export interface Flight { card: Card; fromSeat: number }`
    - `export function playToAnimate(prev: GameView | null, next: GameView): Flight | null`: a flight iff `prev` exists, `next.lastAction?.move === 'play'` and `next.top.id !== prev.top.id`. The card is `next.top`; `fromSeat` is `next.lastAction.seat`.
  - `Hand`: `onPlay(card: Card, from: DOMRect)`, with the rect taken from the clicked button.
  - `Table`:
    - Keeps `shownTop`: the pile shows the previous top until the flight lands.
    - The start box is the stored click rect for your own plays, otherwise that seat's element rect.
    - The end box is the pile element.
    - A new flight first finishes any current one.
    - Under `matchMedia('(prefers-reduced-motion: reduce)')` there is no flight.
  - Discard pile: `data-testid="discard"`, `role="img"`, `aria-label={`Discard pile: ${cardLabel(shownTop)}`}`.

- [ ] **Step 1: Write failing unit tests** `flight.test.ts`. Build a `game(topId, lastAction)` helper. Assert:
  - a play by seat 2 changing the top gives `{ card: next.top, fromSeat: 2 }`;
  - an unchanged top gives `null`;
  - `prev === null` gives `null`;
  - `lastAction.move === 'draw'` gives `null`;
  - a new round (`lastAction: null`, new top) gives `null`;
  - a wild top (`color: null`) is returned as is.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `flight.ts` → unit tests PASS.
- [ ] **Step 4: Write** `e2e/flight.spec.ts`:
  - **"your played card lands on the pile":** play solo; wait for an enabled hand card; read its `aria-label`; click it (pick "Red" if it is a wild). Expect `getByTestId('discard')` to have an `aria-label` containing that label.
  - **"reduced motion shows the card at once":** the same, in a context with `reducedMotion: 'reduce'`. Expect the label within 200 ms of the click (`expect(...).toHaveAttribute(..., { timeout: 200 })`).
- [ ] **Step 5: Run** → FAIL (no `discard` test id).
- [ ] **Step 6: Implement** `FlyingCard.tsx` (a fixed-position `Card` animated with `element.animate`), the `Table` and `Hand` changes, and the pile label.
- [ ] **Step 7: Run** `pnpm test`, `pnpm typecheck` and `pnpm e2e` → all PASS.
- [ ] **Step 8: Check in the browser pane:** a flight from your hand, a flight from a bot seat on desktop and phone, and no stale pile after rapid bot plays.

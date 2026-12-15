# Skip Pulse Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When a skip is played, hold the turn highlight on the skipped seat while a ⊘ pulses and the "NO" clip plays, then show the real next player.

**Architecture:** Client only. A pure function in `flight.ts` finds the skipped seat from the previous and next `GameView`. `turnSound` returns timed sounds; the engine plays the decoded `no.mp3` clip for `skip`. `Table` keeps a `skip` hold in state and renders the turn from it until the pulse's `animationend`.

**Tech Stack:** React 19, CSS modules, Web Audio API, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-15-skip-pulse-design.md`

## Global Constraints

- No git operations, no code comments.
- Pulse: starts after `FLIGHT_MS` (350 ms) when the played card flies, else at once; lasts 600 ms.
- Your-turn chime after a skip plays at `FLIGHT_MS + 600` = 950 ms.
- Reduced motion: the ⊘ fades without scaling.

## Review Focus

- A skip that wins the round: no hold, no pulse, no skip sound.
- A newer update arriving during the hold ends it at once (no stuck highlight).
- You are the skipped player: pulse on your own section, turn line "You're skipped".
- Reload, reconnect or new round: no pulse (covered by `playToAnimate` returning null without a previous view).
- Counter-clockwise direction: the skipped seat is the one before the player.

---

### Task 1: Find the skipped seat

**Files:** Modify `apps/web/src/flight.ts`, `apps/web/src/flight.test.ts`

**Interfaces:** Produces `skippedSeat(prev: GameView | null, next: GameView): number | null`.

- [ ] Tests: clockwise skip from seat 0 of 4 → 1; counter-clockwise skip from seat 0 of 4 → 3; a skip that wins (`winner` set) → null; a number card → null; no previous view → null.
- [ ] Run `pnpm --filter web test` → FAIL (`skippedSeat` is not a function).
- [ ] Implement with `playToAnimate`: null unless the play is a `skip` and `next.winner === null`; else `(fromSeat + next.direction + n) % n`, `n = next.counts.length`.
- [ ] Run → PASS.

### Task 2: Skip sound and delayed chime

**Files:** Modify `apps/web/src/audio/turnSound.ts`, `turnSound.test.ts`, `engine.ts`, `useSound.ts`

**Interfaces:**
- Consumes `skippedSeat`.
- Produces `Sfx = 'tick' | 'yourTurn' | 'skip'`, `interface Cue { sfx: Sfx; delayMs: number }`, `turnSound(prev, next): Cue[]`, `SKIP_HOLD_MS = 600` exported from `turnSound.ts`, `playSfx(kind: Sfx, delayMs = 0)`.

- [ ] Rewrite existing tests to the `Cue[]` shape (`[{ sfx: 'yourTurn', delayMs: 0 }]`, `[]` for quiet). Add: a skip to someone else → `[{ sfx: 'skip', delayMs: 350 }]`; a skip that makes it your turn → skip at 350 plus `yourTurn` at 950.
- [ ] Run → FAIL. Implement. Run → PASS.
- [ ] Engine: on `unlockAudio` graph build, `fetch('/sounds/no.mp3')` → `decodeAudioData`, keep the buffer; failures leave it null. `skip` plays the buffer through `g.sfx` at `currentTime + delay`; does nothing when not loaded. `useSound` plays each cue.

### Task 3: Hold the highlight and pulse

**Files:** Create `apps/web/src/SkipPulse.tsx`. Modify `Table.tsx`, `Hand.tsx`, `Table.module.css`.

**Interfaces:** Consumes `skippedSeat`, `FLIGHT_MS`, `SKIP_HOLD_MS`.

- [ ] Layout effect: `setSkip({ key, seat, delay })` when `skippedSeat` returns a seat (delay `FLIGHT_MS` when the play flies, else 0), otherwise `setSkip(null)`.
- [ ] `turn = skip ? skip.seat : game.turn`; seat `data-active`, turn line and turn bars read it; `myTurn = game.turn === room.you && !skip`. Turn line while holding: "You're skipped" / "{name} is skipped". Draw pile disabled while holding. `Hand` treats a card as playable only when `myTurn`.
- [ ] `SkipPulse({ delay, onDone })`: `aria-hidden`, `data-testid="skip-pulse"`, a white ⊘ SVG on a `#e5484d` disc, absolutely centred in the seat (or in `.me`), `animation: skipPulse 600ms ease-out backwards` with `animationDelay`; `onAnimationEnd` (own target) clears the hold. Reduced motion: `skipFade` (opacity only).
- [ ] No automated test (a skip can't be dealt on demand); checked by eye in the browser.

### Task 4: Verify

- [ ] `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm e2e` all pass.
- [ ] In the browser, play solo until a skip is played by a bot and by you; watch the highlight hold, the pulse, the sound timing, and a phone-size layout.

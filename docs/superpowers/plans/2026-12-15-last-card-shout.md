# Last Card Shouts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bots forget to call Last Card 1 time in 3 and catch humans who forget; every call and catch shows a balloon and plays a sound.

**Architecture:** Server: `chooseMove` takes an `rng` and sometimes skips the call; `Room` runs a catch timer for one bot while a human seat is catchable; bot pace becomes 2–2.8 s. Client: a pure `shoutToShow` in `flight.ts` finds a new call or catch; `turnSound` maps it to `lastCard`/`whistle` cues; `Table` renders a `Shout` balloon on the shouter's seat.

**Tech Stack:** Node, Socket.IO, React 19, CSS modules, Web Audio API, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-15-last-card-shout-design.md`

## Global Constraints

- No git operations, no code comments.
- Bots call Last Card when `rng() < 2/3`. Bot catch delay: 1000 + rng() × 1000 ms. Bot pace: `botDelayMs: [2000, 2800]`.
- Balloon: ~1.2 s pop, hold, fade; reduced motion fades only.

## Review Focus

- A human who calls late (while catchable) before the bot catch fires: no catch.
- The round ends or the catchable seat clears before the catch timer fires: timer cleared, no stale catch.
- Bots never catch bots or taken-over seats.
- A room update that leaves `lastAction` unchanged: no balloon, no sound.
- Your own call: balloon on your area, no alarm for you.

---

### Task 1: Bots forget (`apps/server/src/bot.ts`, `bot.test.ts`)
- [ ] Tests: `chooseMove(view, () => 0)` with 2 cards → `callLast`; `chooseMove(view, () => 0.9)` → plays a card. Existing callLast test passes `() => 0`.
- [ ] Implement `chooseMove(view: GameView, rng: Rng = Math.random)`; `Room.playBot` passes `this.rng`.

### Task 2: Bots catch humans, 2 s pace (`apps/server/src/room.ts`, `room.play.test.ts`, `index.ts`)
- [ ] Tests (fake timers, a human made catchable via room state): a bot catches within 2 s and the human gains 2 cards; a human late call before the timer prevents the catch; a catchable bot is never caught by bots.
- [ ] Implement a `catchTimer` set in `schedule()` when `game.catchable` is a human seat with at least one bot/taken-over seat; cleared in `schedule()` and `clearTimers()`. `index.ts`: `botDelayMs: [2000, 2800]`.

### Task 3: Shout detection and sounds (`apps/web/src/flight.ts`, `flight.test.ts`, `audio/turnSound.ts`, `turnSound.test.ts`, `audio/engine.ts`)
- [ ] `shoutToShow(prev, next): { seat: number; mark: '1' | '!' } | null`: needs a previous view and a `lastAction` that differs (JSON) from the previous one; `callLast` → `'1'` on its seat, `catch` → `'!'` on the catcher.
- [ ] `Sfx` adds `lastCard` and `whistle`; `turnSound` returns `[lastCard]` for someone else's call, `[]` for your own, `[whistle]` for any catch.
- [ ] Engine synthesises the rising alarm and the whistle (sine ~2900 Hz with a 38 Hz LFO, two blasts).

### Task 4: Balloons (`apps/web/src/Shout.tsx`, `Table.tsx`, `Table.module.css`)
- [ ] `Shout({ mark, onDone })`: `aria-hidden`, `data-testid="shout"`, a white speech bubble with a dark "1" or red "!", above the seat; ends on its own `animationend`.
- [ ] `Table` keeps `shout` state set by `shoutToShow` in the layout effect, renders it on the seat or on `.me`.

### Task 5: Verify
- [ ] `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm e2e` pass; in the browser, see a bot's "1", a bot catching you, and you catching a bot.

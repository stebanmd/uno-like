# Round-end and Table Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Roomier seats, confetti and fanfare on a win, a "Not this time" loss with its clip, a sliding turn frame, and a "+N" balloon over the draw pile.

**Architecture:** CSS for seats; `turnSound` returns `victory`/`defeat` cues when a round finishes; the engine synthesises the fanfare, plays and stops the defeat clip; `RoundOver` fires confetti for the winner; `Table` positions one fixed `turnFrame` over the active seat or your hand; `Table` shows `ShoutBalloon` with "+N" on the draw pile.

**Tech Stack:** React 19, CSS modules, Web Audio API, canvas-confetti, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-15-round-end-polish-design.md`

## Global Constraints

- No git operations, no code comments. UI copy in English.

## Review Focus

- Defeat clip keeps playing into the next round or after leaving.
- Frame lands on the wrong element after a resize, a skip hold or a hand size change.
- Frame visible after the round ends.
- "+N" for a single draw or for the new-round deal.
- Confetti or fanfare for a player who did not win.

---

### Task 1: Seats — `.cardFan` heights 38→46 px (phone) and 48→58 px (desktop).
### Task 2: Round-end sounds (`turnSound.ts` + test, `engine.ts`, `useSound.ts`)
- [ ] Tests: playing → finished with `winner === you` → `[{ sfx: 'victory', delayMs: 0 }]`; another winner → `[{ sfx: 'defeat', delayMs: 0 }]`; finished → finished → `[]`.
- [ ] Engine: `victory` fanfare; `defeat` loads `/sounds/defeat.mp3` like `no.mp3`, keeps its source; `stopDefeat()` stops it. `useSound` calls `stopDefeat()` whenever the room is not finished.
### Task 3: `RoundOver` — "You win!" + `confetti({ disableForReducedMotion: true })` on mount for the winner; "{name} wins" + "Not this time…" otherwise.
### Task 4: Turn frame in `Table` — remove the seat outline; one `aria-hidden` fixed frame; a layout effect on `turn`, `game` and window resize sets its rect from the active seat or the hand; hidden when there's a winner; no transition under reduced motion.
### Task 5: "+N" — `ShoutBalloon` takes `mark: string` and `delay`; `Table` shows the largest draw of more than one card on the draw pile.
### Task 6: Verify — typecheck, unit tests, build, e2e; browser check of each part.

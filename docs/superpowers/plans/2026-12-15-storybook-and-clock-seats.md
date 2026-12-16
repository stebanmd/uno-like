# Storybook and Clock Seats Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Storybook with component and scenario stories that run as browser tests, and opponents seated at clock positions.

**Architecture:** `seatLayout.ts` maps (index, count) to clock hours and x/y percentages; `Table` uses it. Storybook 11 (`@storybook/react-vite`) in `apps/web`, with `./socket` aliased to a no-op stub; a `fixtures.ts` builds `RoomView`s; a `Scenario` story component replays a list of rooms into the real `Table` + `useSound`. `@storybook/addon-vitest` adds a browser Vitest project beside the unit project.

**Tech Stack:** React 19, Vite 8, Vitest 5 (+ browser/Playwright), Storybook 11.

**Spec:** `docs/superpowers/specs/2026-12-15-storybook-and-clock-seats-design.md`

## Global Constraints

- No git operations, no code comments, UI copy in English.
- Clock hours: 3 opponents → 9, 12, 3; 4 → 9, 10:30, 1:30, 3; 5 → 9, 10:30, 12, 1:30, 3.

## Review Focus

- Storybook config leaking into the production build (stub socket in the app bundle).
- Unit tests accidentally running in the browser project or vice versa; `pnpm test` at the root still running both packages.
- Scenario "Restart" replaying stale animations (Table keeps `previousGame` across steps).
- Stories that depend on timing (animations) flaking in headless runs.
- Seats overlapping the centre piles or each other at 5 opponents on a 768 px-wide screen.

---

### Task 1: Clock seats — `seatLayout.ts` `clockHours(count): number[]`, `seatPosition(index, count): { x: number; y: number }` (percent of the opponents box), tests for each count and for 9/3 sitting level; `Table` uses it via `--x`/`--y`.
### Task 2: Storybook — devDependencies, `.storybook/main.ts` (framework, `staticDirs: ['../public']`, alias `./socket` → `.storybook/socketStub.ts`), `.storybook/preview.tsx` (imports `index.css`, dark green background, audio unlock listeners), scripts `storybook`, `build-storybook`.
### Task 3: Fixtures (`src/stories/fixtures.ts`) and component stories (Card, Hand, ColorPicker, ColourReveal, SkipPulse, ShoutBalloon, RoundOver, Table 4/5/6 players and states).
### Task 4: `Scenario` component + six scenarios (skip onto you, caught, +4 on a bot, Last Card call, win, loss).
### Task 5: Vitest projects (`unit`, `storybook` in headless Chromium), play functions asserting the outcomes listed in the spec.
### Task 6: Verify — typecheck, unit + story tests, build, e2e, Storybook in the browser; final review.

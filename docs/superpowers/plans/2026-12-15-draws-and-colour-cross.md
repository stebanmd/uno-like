# Draw animation and colour cross Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Animate draws (1, 2, 4 cards), turn the colour picker into a cross, and show other players' chosen wild colour.

**Architecture:** Client only. Two pure functions in `flight.ts` decide what to animate by comparing the previous and next `GameView`. `Table` turns their results into flights and a reveal overlay; `FlyingCard` gains card backs and a start delay.

**Tech Stack:** React 19, CSS modules, Web Animations API, Vitest, Playwright (Chromium).

**Spec:** `docs/superpowers/specs/2026-12-15-draws-and-colour-cross-design.md`

## Global Constraints

- No server or `packages/shared` change.
- No code comments.
- Animations skipped under `prefers-reduced-motion: reduce` (the reveal still shows, fading only).
- Picker buttons keep the accessible names `Red`, `Yellow`, `Green`, `Blue` (E2E helpers click `Red`).
- Flight timing: 350 ms per card, 120 ms between drawn cards, draws wait 350 ms when a card was played in the same update.
- No git operations.

## Review Focus

- Several updates arrive before earlier flights land (fast bots): flights must stack with unique keys and each remove itself.
- Reload or rejoin mid-game: no previous view, so nothing flies.
- A new round after a win: hands jump to 7, nothing flies.
- The draw pile reshuffles: counts are unchanged by it, nothing extra flies.
- Your own wild: no reveal for you, the picker closed.

---

### Task 1: Decide what to animate

**Files:**
- Modify: `apps/web/src/flight.ts`
- Test: `apps/web/src/flight.test.ts`

**Interfaces:**
- Produces: `interface Draw { seat: number; count: number }`, `drawsToAnimate(prev: GameView | null, next: GameView): Draw[]`, `revealedColour(prev: GameView | null, next: GameView, you: number): Color | null`.

- [ ] **Step 1: Write the failing tests** in `flight.test.ts` (extend the `game()` helper to take `counts`, `winner`, `color`):
  - `drawsToAnimate`: counts `[7,7,7,7]→[7,8,7,7]` gives `[{seat:1,count:1}]`; `[7,7,7,7]→[6,7,9,7]` gives `[{seat:2,count:2}]`; `→[7,7,7,11]` gives `[{seat:3,count:4}]`; `prev` null gives `[]`; `prev.winner = 2` with counts `[3,1,0,5]→[7,7,7,7]` gives `[]`.
  - `revealedColour`: wild top played by seat 2, you = 0, `next.color = 'green'` gives `'green'`; same but you = 2 gives `null`; a red number card gives `null`; top unchanged gives `null`; `prev` null gives `null`.
- [ ] **Step 2:** `pnpm --filter @lastcard/web exec vitest run src/flight.test.ts` — Expected: FAIL, functions not exported.
- [ ] **Step 3:** Implement both. `revealedColour` returns `next.color` when `playToAnimate(prev, next)` is non-null, its card has `color === null`, and its `fromSeat !== you`.
- [ ] **Step 4:** Same command — Expected: PASS.

### Task 2: Draw flights

**Files:**
- Modify: `apps/web/src/FlyingCard.tsx`, `apps/web/src/Table.tsx`, `apps/web/src/Table.module.css`
- Test: `e2e/flight.spec.ts`

**Interfaces:**
- Consumes: `drawsToAnimate` from Task 1.
- Produces: `FlyingCard` props `{ card: CardData | null; from: DOMRect; to: DOMRect; delay?: number; onDone: () => void }`, with `data-testid="draw-flight"` on the element when `card` is null; `centredRect(r: DOMRect, width: number): DOMRect` in `flight.ts` (a 2:3 card rect centred on `r`).

- [ ] **Step 1: Write the failing E2E test** `drawing flies a card back to your hand`: solo game, wait for the enabled `Draw a card` button, click it, expect `getByTestId('draw-flight')` to be attached within 1 s. And `reduced motion draws without a flight`: with `reducedMotion: 'reduce'`, draw, expect the hand to grow and `draw-flight` count to stay 0.
- [ ] **Step 2:** `pnpm e2e -- e2e/flight.spec.ts` — Expected: the first new test FAILS (no `draw-flight`).
- [ ] **Step 3:** `FlyingCard`: accept `card: null` (renders the back), `delay` (Web Animations `delay`, `fill: 'backwards'`), and scale by `from.width / to.width` unclamped. In `Table`, give the play flight a `from` made with `centredRect(seatEl rect, pile width)` for opponents and for the `meRef` fallback, so the unclamped scale keeps today's look. Add a `drawFlights` state list of `{ key, from, to, delay }`; in the existing layout effect, for each `Draw` push `count` entries: `from` = draw pile rect, `to` = `centredRect(seat rect, pile width * 0.28)` for opponents or `centredRect(meRef rect, pile width)` for you, `delay` = `(playFlightStarted ? 350 : 0) + i * 120`. Keys from a counter ref. Each entry removes itself on done. Skip under reduced motion. Add a ref on the draw pile button.
- [ ] **Step 4:** `pnpm e2e` — Expected: all pass, including the existing play-flight tests.

### Task 3: Colour cross picker

**Files:**
- Modify: `apps/web/src/ColorPicker.tsx`, `apps/web/src/Table.module.css`
- Test: `e2e/flight.spec.ts` (or a new `e2e/picker.spec.ts`)

**Interfaces:**
- Produces: CSS classes `.cross` (3×3 grid, areas: red top-centre, yellow right, green bottom, blue left, `.crossCentre` middle) and `.petal[data-color]`, reused by Task 4.

- [ ] **Step 1:** No new automated test: a wild cannot be dealt on demand, and waiting for one in E2E takes minutes. The existing E2E helpers already open the picker and click `Red` whenever they hold a wild, which guards the button names.
- [ ] **Step 2:** Rewrite the picker body as the cross: four round buttons (`.petal`), a centre circle (`data-testid="cross-centre"`) filled with and naming the active colour; active = last hovered or focused button, starting with the autofocused `Red`. Keep the dialog role/label, Escape, backdrop click and Cancel.
- [ ] **Step 3:** `pnpm e2e` — Expected: all pass. In the browser pane, hold a wild (keep drawing in a solo game), open the picker, hover each petal and check the centre names it, on desktop and at 375×812.

### Task 4: Reveal another player's colour

**Files:**
- Create: `apps/web/src/ColourReveal.tsx`
- Modify: `apps/web/src/Table.tsx`, `apps/web/src/Table.module.css`

**Interfaces:**
- Consumes: `revealedColour` (Task 1), `.cross` / `.petal` (Task 3).
- Produces: `ColourReveal({ colour: Color; delay: number; onDone: () => void })`.

- [ ] **Step 1:** Covered by Task 1's `revealedColour` tests; no extra automated test (a bot's wild cannot be forced from E2E).
- [ ] **Step 2:** In the layout effect, when `revealedColour` returns a colour, set `reveal` state `{ key, colour, delay }` with `delay = 350` when a play flight started, else 0. `ColourReveal` renders the cross with spans (no buttons), `aria-hidden`, `pointer-events: none`, centred over the piles; the chosen petal scaled up, the rest at 0.3 opacity; a CSS animation (pop in, hold, fade, ~1.2 s, `animation-delay` = `delay`) whose `onAnimationEnd` calls `onDone`. Under reduced motion the keyframes animate opacity only.
- [ ] **Step 3:** `pnpm typecheck && pnpm test && pnpm e2e` — Expected: all pass. Then check by eye in the browser pane (solo game, desktop and 375×812) that a bot's wild shows the reveal and draws fly to seats and to the hand.

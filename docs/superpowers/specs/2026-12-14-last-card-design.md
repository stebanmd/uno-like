# Last Card — design

Date: 2026-12-14 · Status: approved

## Intent

A learning project: a browser card game in the Crazy Eights / shedding family (match by colour or number, action cards, first to empty their hand wins), played solo against bots or with friends on the same local network. "Last Card" is a working name; the UI uses its own name and original card art, not any commercial game's branding.

Success: a group of friends on the same Wi‑Fi can open a URL on laptops or phones, join a room by code, and play a full round without the game breaking or stalling. The code is clean enough to learn from and extend.

## Goals

- Single player: one human vs 3 bots (4 seats).
- Rooms: one host creates a room, others join by code. 4–6 seats per game; the host fills empty seats with bots. Max 6 humans.
- Responsive UI that plays well on a phone in portrait and on desktop.
- Server-authoritative: no client ever receives another player's cards.

## Non-goals (for now)

- Accounts, persistence, history, scores across rounds.
- House rules (stacking +2s, jump-in, 7-0 swaps, Wild Draw Four challenge).
- Chat, spectators, sound, animations beyond simple CSS transitions.
- Internet hosting, matchmaking, more than one server instance.

## Anti-goals

- One disconnected or idle player freezing the game for everyone.
- Any way for a client to see hidden cards (other hands, draw pile order).
- Cards that are hard to read on a phone.

## Constraints

- Monorepo, frontend and backend in this repository.
- React (frontend), Node (backend), TypeScript in both, pnpm workspaces.
- No Redis or database now. **If one is ever needed, it runs from a `docker-compose.yml` in this repo** — never a locally installed service.
- Runs on a local network: one machine runs the server, others connect to `http://<host-ip>:<port>`.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | Server runs every game, solo included. Rules and bots live only on the server; the client renders the state it is sent and sends moves. | One code path, no cheating, rules tested in one place. Solo needs the server running. |
| B | Shared rules package; solo runs fully in the browser, server only for rooms. | Solo works offline, but the game runs in two places and the wiring doubles. |
| C | A, plus game state in Redis. | Survives server restarts; adds Docker and serialization to every move for no current need. |

Chosen: **A**, by the user. It is the simplest and teaches a clean server-decides / client-displays split.

## Architecture

```
apps/
  server/   Node + TypeScript, Socket.IO; serves the built web app in production
  web/      Vite + React + TypeScript
packages/
  shared/   TypeScript types only: cards, player view, socket event payloads
```

- pnpm workspaces. One root `pnpm dev` starts both apps; `pnpm build && pnpm start` runs the server serving the built web app on one port for LAN play.
- **Game engine** (server): pure functions over a plain state object — `createGame(seats)`, `legalMoves(state, seat)`, `applyMove(state, seat, move) → state | error`. No I/O, fully unit-tested.
- **Room manager** (server): in-memory `Map<roomCode, Room>`; owns sockets, seats, bots, timers; calls the engine.
- **Bots** (server): a function `chooseMove(playerView) → move`, using only what a player could see. Acts after a 1–1.8 s delay so humans can follow.
- **Player view**: after every move the server sends each seat its own view: own hand, others' names + card counts + whether a bot has taken the seat, top discard, current colour, direction, whose turn, legal moves for this player, last action (for a short "Bot 2 played +2" message).
- Client state: React `useReducer` fed by socket events. No state library.
- Every incoming move is validated by the engine; illegal moves are rejected with an error event and change nothing.

## Rules

- Deck of 108: per colour (red, yellow, green, blue) one 0, two each of 1–9, two Skip, two Reverse, two Draw Two; plus 4 Wild and 4 Wild Draw Four.
- Deal 7 each. Flip the top card to start; if it is not a number card, put it back and reshuffle until it is. *(my call: simpler than applying a starting action card)*
- Seat order is the join order; the player after the host (seat 0) goes first. *(my call)*
- On your turn: play a card matching the current colour or the top card's number/symbol, or any Wild. You may draw instead even if you could play. After drawing one card you may play that card if legal, otherwise your turn passes.
- Skip: next player loses their turn. Reverse: direction flips. Draw Two: next player draws 2 and loses their turn. Wild: choose colour. Wild Draw Four: choose colour; next player draws 4 and loses their turn. Wild Draw Four can be played any time (no challenge rule).
- Empty draw pile: shuffle the discard pile (except the top card) into a new draw pile.
- **Last card call:** a player who has 2 cards may press "LAST CARD!" on their turn before playing. If a player ends their turn holding 1 card without having called, a catch window opens on them. It is engine state, and it closes at the next play or voluntary draw by any player (forced draws from +2/+4 do not close it), or when the player calls late. Any other player can press "Catch!" while it is open; the caught player draws 2. Bots always call and never catch; only humans catch.
- The first player to empty their hand wins the round. The room then shows the result and the host can start another round with the same seats.

## Rooms and seats

- Landing screen: enter a display name (stored in `localStorage`), then **Play solo**, **Create room**, or **Join room** (4-letter code).
- Play solo: the server creates a private room with 3 bots and starts immediately.
- Lobby: shows seats; the host can add/remove bots and press Start, enabled when seats total 4–6. Others see the lobby update live.
- A room is full at 6 seats, humans plus bots. Joining a full room or a room mid-game is refused, except as a reconnect.
- Each browser keeps a random `playerId` in `localStorage`; reconnecting with the same `playerId` reclaims the seat, as long as a bot has not taken it.
- Disconnected in the lobby: the seat is freed at once (rejoin with the code).
- **Turn timer: 15 s per human turn**, one server constant so it is easy to change. Shown as a shrinking bar on the active seat.
  - A player who disconnects mid-game keeps their seat and can reconnect at any time before the timer runs out on their turn.
  - When the timer runs out — whether the player is disconnected or connected but idle — **a bot takes over that seat with the same hand** for the rest of the round, and every player sees a message such as "Ana is now played by a bot". The seat shows a bot badge from then on.
  - *(my call)* A replaced player cannot reclaim the seat during that round; they are back as a human for the next round if they are connected when it starts.
- **Host handover:** whenever the host disconnects or is replaced by a bot, host passes to the next connected human in seat order.
- **Room cleanup:** a room is deleted once it has had no connected humans for 5 minutes (so a page refresh in a solo game does not lose the game).

## Look and feel

- Card style **C, glossy gradient** (chosen by the user): per-colour gradient, soft concentric rings, a light sheen, white symbols with shadow, conic four-colour gradient for wilds, dark purple back with the game name. Colours: red `#E5484D`, yellow `#F5B83D`, green `#30A46C`, blue `#3E63DD`. Mockup (local only, git-ignored): `.superpowers/brainstorm/*/content/cards-and-layout.html`.
- Cards are CSS + text glyphs (no image assets): `⊘` Skip, `⇄` Reverse, `+2`, `★` Wild, `+4`.
- *(my call)* Below ~480 px width the rings are dropped and the symbol enlarged, since style C loses legibility at small sizes.
- Table layout (approved mockup): opponents along the top (phone) or around the table (desktop) with name + card count; draw and discard piles in the centre with direction and current colour; own hand at the bottom, overlapped and horizontally scrollable on phone; playable cards raised; active seat outlined in yellow.
- Mobile first. Minimum supported width 360 px, touch targets ≥ 44 px. Wild colour picker is a full-width sheet on phone.

## Testing

- Vitest for the engine (deal, legality of every card type, each action effect, reshuffle, last-card call and catch, win) and for bot move choice always being legal.
- A socket-level test for one full room flow (create, join, fill with bots, start, play to completion with bots only).
- **E2E (Playwright, Chromium only)** against the built app: (1) solo game loads and a human can play or draw a card; (2) two browser contexts create and join a room by code, the host fills with bots and starts, both see the table; (3) an idle human is replaced by a bot after the timer and the other player sees the notice. The timer constant is overridable by an env var in tests only, so the E2E run does not wait 15 s.
- Phone layout checked in Playwright with a mobile viewport; real-phone check over the LAN by hand.

## Left to the builder

- Bot strategy beyond "always legal" (suggested: prefer matching colour, keep wilds for last, choose the colour most held).
- Exact Socket.IO event names and payload shapes (defined in `packages/shared`).
- Lint/format setup, folder structure inside each app, CSS approach (plain CSS modules suggested).
- Port numbers and how `pnpm dev` runs both apps.

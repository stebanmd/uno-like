# Last Card

A shedding card game for the browser, played solo against bots or with friends on the same network. It follows the familiar "match the color or the number" rules, with its own name and card design.

## Playing

- **Solo:** you against three bots, no turn timer.
- **Room:** the host creates a room and shares its four-letter code. Up to six seats; the host fills empty ones with bots and starts the round. Each turn has a 15 s timer: when it runs out, a bot plays that seat until the next round.

### Rules

- Everyone starts with 7 cards. Play a card that matches the top card's color, number or symbol, or a wild.
- Can't play? Draw one card. If it fits you may play it, or keep it and pass.
- **Skip** skips the next player. **Reverse** flips the direction. **Draw two** makes the next player draw 2 and lose their turn.
- **Wild** lets you choose the color. **Wild draw four** does the same and the next player draws 4 and loses their turn.
- **Last card:** when you play down to one card, press **LAST CARD!** before anyone catches you. Until the next player moves, any other player can press **Catch!** and you draw 2. Bots forget sometimes, and they catch you too.
- First to empty their hand wins the round.

## Running it

Needs Node 22 or newer and pnpm 10.

```bash
pnpm install
pnpm build
pnpm start
```

The server prints its network addresses; open one on any device on the same Wi-Fi. Port 3000 by default.

For development, `pnpm dev` runs the server (port 3000) and the Vite dev server together, with the web app proxying the socket to the server.

### Environment

| Variable           | Default                  | What it does                |
| ------------------ | ------------------------ | --------------------------- |
| `PORT`             | `3000`                   | HTTP and socket port        |
| `LASTCARD_TURN_MS` | `15000`                  | Turn timer in room games    |
| `LASTCARD_LOG_DIR` | `logs/` at the repo root | Where play logs are written |

### Play logs

The server writes one file per round, in a folder per day: `logs/2026-12-16/MLXH-143205.jsonl` (room code and the time the round started; the day and time are UTC). Each line is a JSON event:

- `start`: seats, host, first card, who plays first;
- `move`: who did what (`play`, `draw`, `pass`, `callLast`, `catch`), the card, the current color, every player's card count and who is next;
- `takeOver`: a bot took over an idle player;
- `end`: the winner and how many turns the round took.

Players' hands are never written. `logs/` is git-ignored.

## Scripts

| Command                                 | What it does                                                                |
| --------------------------------------- | --------------------------------------------------------------------------- |
| `pnpm dev`                              | Server and web app in watch mode                                            |
| `pnpm build`                            | Builds the web app into `apps/web/dist`                                     |
| `pnpm start`                            | Runs the server, which also serves the built app                            |
| `pnpm test`                             | Unit tests, plus every Storybook story rendered in headless Chromium        |
| `pnpm e2e`                              | Playwright end-to-end tests (builds and starts its own server on port 3100) |
| `pnpm typecheck`                        | TypeScript across all packages, e2e tests and config files                  |
| `pnpm lint`                             | oxlint, warnings fail the run                                               |
| `pnpm format` / `pnpm format:check`     | oxfmt formatting                                                            |
| `pnpm --filter @lastcard/web storybook` | Storybook on port 6006                                                      |

## Project layout

```
apps/server    Node + Express + Socket.IO. The server owns the game: rules engine
               (src/engine), rooms, bots, turn timers, input validation and play logs.
apps/web       React 19 + Vite. Renders what the server sends, animations, Web Audio
               sounds. Storybook stories live next to the components and in src/stories.
packages/shared  Types and constants shared by both apps.
e2e            Playwright tests that play real games in the browser.
docs           Design notes and plans for each round of changes.
```

The server is authoritative: clients only send moves, and each player receives a view with their own hand and the other players' card counts.

## Security notes

The server is meant for a trusted local network. It still guards against misbehaving clients: one open room per connection, a cap on rooms, a per-address limit on creating and joining rooms, small message size, same-origin sockets, and names cleaned of control characters.

## Assets

The sound clips in `apps/web/public/sounds` (`no.mp3`, `defeat.mp3`) come from myinstants.com and have no stated licence. Replace them before any public release. Every other sound is synthesized in the browser.

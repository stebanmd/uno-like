# Last Card

A shedding card game for the browser, played solo against bots or with friends in a shared room. It follows the familiar "match the color or the number" rules, with its own name and card design.

## Playing

- **Solo:** you against 3 to 7 bots, no turn timer. Reloading the page resumes the game; closing the tab ends it.
- **Keyboard:** arrows move, Enter chooses, Shift draws, Z/X/C/V call Last card, Challenge, Catch and Jump in, H shows the house rules, M mutes, Esc goes back or leaves, Ctrl shows or hides the key labels. The list is also in How to play.
- **Privacy:** a first-visit notice says what is saved in the browser, and the Privacy screen on the home page can erase it.
- **Room:** the host creates a room and shares its four-letter code or a join link. A round needs 4 to 8 players; when the host starts, they choose how many bots fill the empty seats, and a short countdown runs before the deal. Each turn has a 15 s timer: when it runs out, a bot plays that seat until the next round. The match ends as soon as every human has pressed Leave.

Before a solo game or a room, the host can turn on house rules (see below).

### Rules

- Everyone starts with 7 cards. Play a card that matches the top card's color, number or symbol, or a wild.
- Can't play? Draw one card. If it fits you may play it, or keep it and pass.
- **Skip** skips the next player. **Reverse** flips the direction. **Draw two** makes the next player draw 2 and lose their turn.
- **Wild** lets you choose the color. **Wild draw four** does the same and the next player draws 4 and loses their turn.
- **Last card:** when you play down to one card, press **LAST CARD!** before anyone catches you. Until the next player moves, any other player can press **Catch!** and you draw 2. When several players owe the call at once, each can be caught. Bots forget sometimes, and they catch you too.
- First to empty their hand wins the round.

### House rules

All off by default; the host picks them before the round, and the table's **Rules** button shows which are on.

- **Stack +2 and +4:** answer a +2 with a +2, or a +4 with a +4. The total keeps growing until someone can't stack, and they draw it all. A player with nothing to stack draws automatically after a short wait.
- **Draw until you match:** with no playable card, keep drawing until one fits. Then play it, or keep it and draw again.
- **Jump in:** when a card lands, anyone holding the identical card (same kind, color and value) has 1.5 s to play it out of turn, even on their own card. Play carries on from the jumper, and the card's effect counts from them: a skip skips the player after the jumper. Jumping in on a +2 spares the player who was about to draw; with Stack on, the totals add up instead. Wilds and +4s can't be jumped in on. Bots jump in too.
- **Challenge:** the victim of a +4 may challenge it instead of drawing. If the player held a card they could have played instead (same color, number or symbol; wilds aside), the bluff is caught and they draw the cards; if not, the challenger draws them plus 2. Either way the chosen color stays and play passes to the player after the victim. With Stack on, only a victim with no +4 to answer can challenge, and the challenge judges the player who started the chain, against the stack's whole total. Bots challenge 65% of the time, and play a +4 they could have held back half the time.
- **Swap 'n Twist:** adds two Swap and two Twist cards to every color. They play on their color or on the same symbol. Swap trades hands with a player you pick by clicking their seat (Escape cancels; if time runs out first, you swap with whoever holds the fewest cards). Twist moves every hand one seat along the direction of play. Played as your last card, either one just wins the round. Anyone handed a one-card hand must call Last card and can be caught; a Twist can leave several players owing the call at once. Neither card can be jumped in on. Bots swap with whoever holds the fewest cards.
- **Chaotic Cards:** adds two black TNT, two black Trap and two black Paint Bucket cards. They play on any card, with no color to pick, and do not stay on the discard pile: the color and the top card stay as they were. TNT gives every player, the one who played it too, a random 0 to 2 cards, shown over the seat of everyone who got any, and is then shuffled back into the draw pile, along with any set Trap, which it removes without springing. Trap waits on the draw pile, where everyone can see it, and gives whoever draws next 2 cards more: any draw sets it off (a normal draw, Draw 'til match once, a +2 or +4, a stack, a catch, losing a challenge), the TNT's cards aside, and the player who set it can fall in it too. Two traps catch two different draws. A set Trap card stays on the draw pile until it springs and only then is shuffled back in, so at most two traps wait at once. Paint Bucket turns the current color white: the next card can be of any color, and its color takes over. The table stays white while players draw, pass or play another black card without a color. It goes straight back into the draw pile. A +4 played on a white table is a bluff for anyone holding a colored card. Played as your last card, any of the three just wins the round. None can be played on a waiting +2 or +4, stacked or jumped in on. Bots play one they hold half the time, and always rather than draw.

## Running it

Needs Node 22 or newer and pnpm 10.

```bash
pnpm install
pnpm build
pnpm start
```

The server prints its network addresses; open one on any device on the same Wi-Fi. Port 3000 by default.

For development, `pnpm dev` runs the server (port 3000) and the Vite dev server together, with the web app proxying the socket to the server.

### Docker

```bash
docker build -t last-card .
docker run --init -p 3000:3000 last-card
```

`--init` lets the container stop at once. The server takes the variables below (`-e`). Play logs go to `/app/logs` and are lost with the container unless you mount a volume there.

### Environment

| Variable                            | Default                  | What it does                                            |
| ----------------------------------- | ------------------------ | ------------------------------------------------------- |
| `PORT`                              | `3000`                   | HTTP and socket port                                    |
| `LASTCARD_TURN_MS`                  | `15000`                  | Turn timer in room games                                |
| `LASTCARD_LOG_DIR`                  | `logs/` at the repo root | Where play logs are written                             |
| `LASTCARD_LOG_DAYS`                 | `30`                     | Days play logs are kept before being deleted            |
| `LASTCARD_COUNTDOWN_MS`             | `4000`                   | Countdown before a room's round starts                  |
| `LASTCARD_ROOM_REQUESTS_PER_MINUTE` | `20`                     | Room creations and joins allowed per address per minute |
| `LASTCARD_MAX_ROOMS`                | `200`                    | Rooms open at once                                      |
| `LASTCARD_PROXY_HOPS`               | `0`                      | Reverse proxies in front of the server                  |

### Play logs

The server writes one file per room round (solo games are not logged), in a folder per day: `logs/2026-12-16/143205_MLXH.jsonl` (the time the round started and the room code; the day and time are UTC). Each line is a JSON event:

- `start`: seats, host, first card, who plays first;
- `move`: who did what (`play`, `draw`, `pass`, `callLast`, `catch`, `challenge`), the card, the current color, every player's card count and who is next. A play made out of turn carries `jumpIn: true`. A catch, a challenge and a Swap carry `target`, the seat they hit; a challenge also carries `bluff` and `count`. A TNT carries `blast`, the cards each seat drew; any move that set off a trap carries `sprung`, the seat that fell in it, and a `count` that includes the 2 extra cards;
- `takeOver` / `resume`: a bot took over an idle player, or the player took their seat back;
- `leave` / `rejoin`: a player left in the middle of a round (`quit: true` if they pressed Leave, `false` if the connection dropped, a page reload included), or came back;
- `host`: the host changed;
- `reshuffle` / `deckEmpty`: the discard pile was shuffled back in, or there were not enough cards to draw;
- `end`: the winner and how many turns the round took.

Players' hands are never written. When it starts, and once a day after that, the server deletes rounds older than `LASTCARD_LOG_DAYS`. `logs/` is git-ignored.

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
apps/server    Node + Express + Socket.IO. Runs room games, validates input and
               writes play logs.
apps/web       React 19 + Vite. Renders what the server sends, animations, Web Audio
               sounds. Storybook stories live next to the components and in src/stories.
packages/engine  Rules engine (src/engine), rooms, bots and turn timers. The server
                 runs it for rooms, the browser for solo games.
packages/shared  Types and constants shared by both apps.
e2e            Playwright tests that play real games in the browser.
docs           Design notes and plans for each round of changes.
```

In rooms the server is authoritative: clients only send moves, and each player receives a view with their own hand and the other players' card counts. Solo games run entirely in the browser and take up no room on the server.

## Security notes

The server was built for a local network and has not been hardened for the public internet. It guards against misbehaving clients: one open room per connection, a cap on rooms, a per-address limit on creating and joining rooms, small message size, same-origin sockets, and names cleaned of control characters.

Behind a reverse proxy, set `LASTCARD_PROXY_HOPS` to the number of proxies (usually `1`), so the limit applies to each player and link previews get `https://` addresses. The proxy must keep the `Host` header and pass WebSockets through. Leave it at `0` when players reach the server directly, or they could fake their address.

## Assets

The sound clips in `apps/web/public/sounds` (`no.mp3`, `defeat.mp3`) come from myinstants.com and have no stated licence. Replace them before any public release. `trap-set.mp3` and `trap-snap.mp3` are cuts of Freesound sounds 712556 (artninja) and 270400 (littlerobotsoundfactory); check their licences, and credit them here if they need it. Every other sound is synthesized in the browser.

# Draw animation and colour cross — design

Status: approved 2026-12-15.

## Why

Drawing is invisible today: an opponent's fan just grows and your hand just changes. The colour picker is a plain 2×2 grid, and when someone else plays a wild the only sign of the chosen colour is the small pill under the piles.

## Goals

- When anyone draws, face-down cards fly from the draw pile to that player: one for a draw, two for +2 (and for being caught), four for +4.
- The colour picker shows the four colours as a cross, with the hovered or focused colour named in the middle.
- When another player or a bot plays a wild or +4, everyone else briefly sees which colour was chosen.

## Non-goals

- No server or protocol change.
- No sound for draws.
- Drawn cards of your own fly face-down; they are already in your hand when they land.
- The player who chose the colour does not see the reveal.

## Approaches

1. **Diff card counts on the client (picked).** `GameView.counts` already holds every hand size, so a rising count says who drew and how many, whatever caused it (draw, +2, +4, catch). No server change.
2. Add a `drew` field to `LastAction` on the server. More precise for the cause, but a protocol change, and `+2`/`+4` set `lastAction` to the play, not the draw, so it would need a second field anyway.
3. Animate from `lastAction` alone. Misses catches and the cards the next player draws after a +2/+4.

## Design

- **Detection** (pure, in `flight.ts`): `drawsToAnimate(prev, next)` returns `{ seat, count }` for every seat whose count rose. Nothing when there is no previous view or the previous view had a winner (a new round deals fresh hands).
- **Draw flight**: card backs leave the draw pile 120 ms apart and fly 350 ms, the same flight as a played card. Opponents' cards land on their seat at fan-card size; yours land on your hand at pile size. If a card was played in the same update, the draws start after it lands (350 ms). Skipped under reduced motion.
- **Picker**: same dialog, same buttons named Red/Yellow/Green/Blue, laid out as a plus: red top, yellow right, green bottom, blue left. A centre circle takes the colour and name of the hovered or focused button. A tap still picks at once. Escape, backdrop and Cancel still close it.
- **Reveal**: `revealedColour(prev, next, you)` returns the chosen colour when the new top card is a wild played by another seat. The same cross appears over the piles without buttons, the chosen colour large and the others faded, for about 1.2 s after the card lands. It cannot be clicked through to or focused.

## Left to the builder

Exact sizes, easing and the reveal's fade curve.

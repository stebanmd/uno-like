# Skip pulse — design (short)

## Intent

When someone plays a skip, every player should see who lost their turn before the turn moves on: a block symbol (⊘) pulses on the skipped seat, a "nope" sound plays, then the highlight moves to the next player.

## Approaches

1. **Hold the highlight (picked).** For about a second the page shows the turn on the skipped seat with the ⊘ pulsing, then shows the real next player. The server is unchanged. The cost: in a LAN game the next human's 15 s timer started on the server when the skip landed, so they lose about 1 s of it. Solo games have no timer.
2. **Pulse only.** The ⊘ pulses while the highlight jumps straight to the next player. Rejected: the turn visibly moves before the animation ends.
3. **Server pause.** The server waits after a skip before moving the turn. Rejected: the engine would need a new "pending" state, or the next human could still play during the pause.

## Behaviour

- **Trigger.** Only a skip card played by anyone, including you. Not +2 or +4, which already show cards flying. Not a skip that wins the round.
- **Skipped seat.** The seat after the player, in the current direction.
- **Timing.** The pulse starts when the played card lands (after the 350 ms flight, or at once when the flight is skipped) and lasts 600 ms. The hold ends when the pulse ends, or earlier if a newer game update arrives.
- **While holding:**
  - the seat highlight is on the skipped seat;
  - the turn line reads "Bot 1 is skipped" or "You're skipped";
  - if you're next, your cards stay dimmed and the draw pile stays disabled until the hold ends;
  - the turn bar shows nothing until the hold ends.
- **Sound.** The "NO, Meme" clip (`apps/web/public/sounds/no.mp3`, 3.5 KB, from myinstants.com, no stated license: replace it before any public release) plays when the card lands. It is fetched and decoded once, when audio unlocks, and plays through the same mute and effects gain as the other sounds. If it fails to load, a skip is silent. If you're the next player, the your-turn chime plays when the hold ends, instead of together with the "nope".
- **Reduced motion.** The ⊘ fades in and out without scaling.
- **No replay.** A page reload, reconnect or new round never plays the pulse.

## Left to the builder

The exact component and file split, the ⊘ glyph (an SVG, styled like the mock: a white ⊘ on a red `#e5484d` disc), and how the pulse is anchored on your own section when you're the skipped player.

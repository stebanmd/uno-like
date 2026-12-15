# Last Card shouts — design (short)

## Intent

Make the Last Card moment loud and catchable. When someone calls Last Card, everyone else sees and hears it. When someone forgets, the others get a real chance to catch them, and the catch is just as loud. Bots take part, so solo games have stakes too.

## What already exists (unchanged)

- With 2 cards on your turn you can call LAST CARD! before playing.
- Playing down to 1 card without calling makes you catchable. Any other player, including the one whose turn it is, can press Catch!, and the caught player draws 2.
- The catch window closes when the next player plays or draws. The caught player can save themselves by calling late until then.

## Approaches

The rules already live on the server, so there is one sensible way: bots and timing on the server, balloons and sounds on the client.

- **Bots and timing in `Room`/`chooseMove` (picked).** The user chose a synthesised referee whistle over the Navi "Hey!" clip, and a 2 s bot pause that always applies.
- **Client-side delay of bot moves.** Rejected: the server would still apply the move early, so a catch could be refused.
- **New catch-window state in the engine.** Rejected: the existing `catchable` already models the window.

## Behaviour

- **Bots forget.** A bot with 2 cards on its turn calls Last Card 2 times in 3. The other time it plays without calling and becomes catchable. A seat taken over by a bot behaves the same.
- **Bots catch humans.** While a human seat is catchable, one random bot (not the catchable seat) presses Catch! after a random 1–2 s. Bots never catch other bots, so catching a forgetful bot is the human's job.
- **Bot pace.** Bots always wait 2–2.8 s before moving (was 1–1.8 s), so there is always time to catch.
- **"1" balloon.** When anyone calls Last Card, a speech balloon with a big "1" pops on that player's seat, or on your own area if it's you. Everyone sees it.
- **"!" balloon.** When anyone catches someone, a balloon with "!" pops on the catcher's seat. The caught player's 2 cards fly in, as already built.
- **Balloons.** About 1.2 s, the same pop-in, hold and fade as the colour reveal. Under reduced motion they only fade. They never replay on reload, reconnect, a new round or an update that leaves the last action unchanged.
- **Sounds.**
  - Last Card call: a rising two-note alarm, synthesised, played for everyone except the caller.
  - Catch: a short synthesised referee whistle, played for everyone. The whistle needs no download or licence.

## Left to the builder

The balloon's shape and colours (a white speech bubble with a dark "1" or a red "!" fits the table), exact synth parameters, and file split.

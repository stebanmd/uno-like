# Last Card — sound, card back, start screen, play animation

Date: 2026-12-14 · Status: approved · Builds on `2026-12-14-last-card-design.md`

## Intent

The game works but feels flat. This round adds atmosphere and polish: background music, a sound when the turn changes, a proper card back, a nicer start screen, and a card that visibly flies to the pile when someone plays. All of it is frontend only. Each device plays its own sound, and the server and the game rules do not change.

## Goals

- **Background music:** one original looping tune while a round is being played.
- **Turn sounds:** a soft tick on every turn change, and a brighter two-note chime when it becomes your turn.
- **Mute button** on the table, remembered per device.
- **Card back C (tile pattern):** navy with a woven four-colour tile pattern and a round white-ringed badge holding a small fan of three cards (red, yellow, blue). No text. Must stay legible at the phone draw-pile size.
- **Start screen C (glass panel):** decorative glossy cards floating in the background, the title, and one frosted panel with **Play** / **Join** tabs.
  - Play tab: name, "Play solo", "Create a room".
  - Join tab: name, room code, "Join room".
- **Play animation:** when anyone plays a card, a copy of it flies from where it came from to the discard pile, about 350 ms, with a slight turn. That is your hand card for your own plays, and the player's seat for opponents and bots.

## Non-goals

- Choosing between tracks, volume sliders, or synchronising music between players.
- Animations for drawing cards, dealing, or catches.
- Any server or rule change.

## Anti-goals

- Sound that starts before the player has tapped anything. Browsers block it, and it is rude.
- Music that keeps playing in a hidden tab or after leaving the game.
- An animation that hides the real state for long or blocks input. The board must never be wrong after the animation ends.
- Motion for people who asked their system for reduced motion.

## Approaches

**Music and sounds**

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | Hand-written Web Audio sequencer: oscillators and gain envelopes, note data in a small tune file, look-ahead scheduling. | No dependency, about 150 lines, full control over the sound. More code to own than a library. |
| B | Tone.js | Pleasant API, but a sizeable dependency for one loop and two blips. |
| C | Pre-rendered audio file | Best fidelity, but needs offline tooling, adds a binary asset, and cannot be tweaked in code. |

**Play animation**

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | A floating copy of the card animated with the Web Animations API, from a measured start box to the discard pile's box. | No dependency; works across the hand, the seats and the pile. Needs the start position measured before the card leaves the hand. |
| B | Motion (framer-motion) shared-layout animation | Less positioning code, but a large dependency, and it is awkward for opponents' cards that never exist on screen. |
| C | CSS transitions only | Cannot move an element between separate containers. |

The user chose the original-music direction (A) and handed the remaining choices to the builder. Both picks avoid new dependencies.

## Design

### Sound (`apps/web/src/audio/`)
- One `AudioContext`, created and resumed on the first user gesture, through any button press in the app. A master gain, with music below the effects.
- **Tune:** original, upbeat, light, around 110 BPM, 8 bars, looping without a seam.
  - Voices: triangle bass, quiet square-wave chords, a pulse lead, and short noise hi-hats.
  - Notes live as data. A pure function returns the notes that fall inside a time window, so the scheduler is testable.
- **Music lifecycle:**
  - Starts when the phase becomes `playing`.
  - Fades out over about 1 s when the round ends, when leaving, or in the lobby and on the start screen.
  - The context is suspended while the tab is hidden and resumed when it is visible again, if music should be playing.
- **Turn sounds:** a pure function compares the previous and next room view and returns `'yourTurn'`, `'tick'` or nothing.
  - `'yourTurn'` when `game.turn` changes to `you`.
  - `'tick'` when it changes to anyone else.
  - Nothing when the turn is unchanged, or the round is over.
- **Mute:** a speaker button at the top corner of the table, with the label "Mute sound" / "Unmute sound" and `aria-pressed`. It silences music and effects and is stored in `localStorage` as `lc.muted`.

### Card back
- Replaces the "LAST CARD" text back everywhere: the draw pile, and the floating cards on the start screen where a back is shown.
- Pure CSS, scaled from `--w` like the faces.

### Start screen
- Floating cards are decorative: `aria-hidden`, a slow drift animation, no drift under reduced motion.
- The panel is centred, max width about 380 px. On desktop the floating cards spread wider around it.
- Tabs use proper `tablist` / `tab` / `tabpanel` roles.
- The room code is one wide input with big, spaced letters, upper-cased as you type. It accepts a pasted code.
- The name is shared by both tabs.

### Play animation
- The hand's card positions are measured on every render and kept by card id, so a card's last position is known after it leaves the hand.
- When the discard top changes because of a `play`:
  - Start box: your stored card position, or the centre of that player's seat.
  - End box: the discard pile.
  - A fixed-position copy of the card animates between them.
  - The pile keeps showing the previous top card until the copy lands, then swaps.
- A new play arriving mid-flight finishes the current flight at once.
- With reduced motion there is no flight; the pile updates straight away.

## Testing
- **Unit (Vitest, web):**
  - the turn-sound decision for every case;
  - the tune window function: notes are returned once per loop, the loop length is exact, nothing is lost at the boundary;
  - the "which play should animate" decision from previous to next view.
- **E2E (Playwright):** update the flows for the new start screen.
  - Mute toggles `aria-pressed` and survives a reload.
  - After you play a card, the discard pile shows it.
- **By eye in the browser pane:** the card back at both sizes, the start screen on phone and desktop, the flight from your hand and from a bot seat, and the music and sounds.

## Left to the builder
- The melody and arrangement, provided they are original and fit "upbeat, light, not tiring".
- The exact synth parameters, the floating cards' positions and drift paths, and the easing curves.

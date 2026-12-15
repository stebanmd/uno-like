# Round-end and table polish — design (short)

## Intent

Small polish before i18n: roomier seats, a satisfying win, a softer loss, a turn highlight that travels, and a loud "+N" when someone must draw several cards. UI copy stays in English; translation comes later.

## Behaviour

- **Seats.** The card fan gets more height so the cards no longer touch the seat's bottom edge, on phones and desktop.
- **Win.** The winner sees "You win!", a `canvas-confetti` burst (disabled under reduced motion) and a short synthesised fanfare.
- **Loss.** Everyone else sees "{name} wins" and "Not this time…", and hears the "walay final" clip (`apps/web/public/sounds/defeat.mp3`, 148 KB, from myinstants.com, no stated licence: replace it before any public release). It stops when a new round starts or you leave.
- **Turn frame (option A, picked).** One yellow frame slides from the active seat to the next instead of each seat's outline switching on and off. On your turn it slides down and wraps your hand. It follows the skip hold, hides when the round ends, and jumps without sliding under reduced motion.
- **"+N" balloon.** When anyone draws more than one card in one update (+2, +4, caught), the shout balloon shows "+2" or "+4" over the draw pile, timed with the first drawn card leaving it.

## Approaches

- Frame: **sliding frame (picked)** vs a light running round the active seat's border (rejected by the user after the mock).
- Win sound: **synthesised fanfare (picked)**, no download or licence. Loss sound: the user's clip.
- Confetti: **`canvas-confetti` (picked, ISC, ~6 KB)**, as the user suggested a library; hand-rolled CSS confetti rejected as more code.

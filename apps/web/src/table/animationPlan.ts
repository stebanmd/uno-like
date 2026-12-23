import { DEAL_GAP_MS, DRAW_GAP_MS, HAND_SIZE, timeline, type GameView } from '@lastcard/shared';
import {
  challengeOutcome,
  drawsToAnimate,
  handsToMove,
  momentOf,
  playToAnimate,
  revealedColor,
  shoutToShow,
  skippedSeat,
} from './tableEvents';

const MOVED_CARDS_SHOWN = 6;
const MOVED_CARD_GAP_MS = 40;

interface TurnHold {
  seat: number | null;
  ms: number;
  onVictim?: { seat: number; ms: number };
}

export function planAnimations(previous: GameView | null, game: GameView, you: number) {
  const moment = momentOf(previous, game, you);
  const times = moment ? timeline(moment) : null;
  const play = playToAnimate(previous, game);
  const dealing = moment?.type === 'deal';
  const draws = dealing ? [] : drawsToAnimate(previous, game);
  const trapped = moment?.trap ?? 0;
  const mostDrawn = Math.max(0, ...draws.map(d => d.count)) - trapped;

  const color = revealedColor(previous, game, you);
  const skipped = skippedSeat(previous, game);
  const outcome = challengeOutcome(previous, game);

  const blast =
    times?.blastAt != null && game.winner === null
      ? {
          delay: times.blastAt,
          shouts: (game.lastAction?.blast ?? []).flatMap((count, seat) => (count > 0 ? [{ seat, mark: `+${count}` }] : [])),
        }
      : null;

  const turnHold = (): TurnHold | null | undefined => {
    if (dealing) return { seat: null, ms: times!.endsAt };
    if (!previous || previous.turn === game.turn) return undefined;
    if (!times) return null;
    const victim = draws[0]?.seat;
    const onVictim = times.victimAt != null && victim !== undefined ? { seat: victim, ms: times.endsAt - times.victimAt } : undefined;
    return { seat: previous.turn, ms: times.victimAt ?? times.endsAt, onVictim };
  };

  const handMoves = () => {
    const moves = handsToMove(previous, game);
    if (moves.length === 0 || times?.handsAt == null) return null;
    const { handsAt, endsAt } = times;
    return {
      counts: previous!.counts.map((count, seat) => count - (seat === game.lastAction!.seat ? 1 : 0)),
      hand: previous!.hand.filter(c => c.id !== play!.card.id),
      ms: endsAt + (MOVED_CARDS_SHOWN - 1) * MOVED_CARD_GAP_MS,
      flights: moves.flatMap(({ from, to, count }) =>
        Array.from({ length: Math.min(count, MOVED_CARDS_SHOWN) }, (_, i) => ({ from, to, delay: handsAt + i * MOVED_CARD_GAP_MS })),
      ),
    };
  };

  const seats = game.counts.length;
  const drawFlights = dealing
    ? Array.from({ length: seats * HAND_SIZE }, (_, i) => ({ seat: (you + 1 + i) % seats, delay: i * DEAL_GAP_MS }))
    : draws.flatMap(({ seat, count }) => {
        const normal = count - (seat === game.lastAction?.sprung ? trapped : 0);
        return Array.from({ length: count }, (_, i) => ({
          seat,
          delay: i < normal ? (times?.drawsAt ?? 0) + i * DRAW_GAP_MS : times!.trapDrawsAt! + (i - normal) * DRAW_GAP_MS,
        }));
      });

  return {
    play,
    reveal: color && times?.revealAt != null ? { color, delay: times.revealAt } : null,
    skip: skipped !== null && times?.skipAt != null ? { seat: skipped, delay: times.skipAt } : null,
    spinAt: times?.spinAt ?? null,
    blast,
    splash: times?.splashAt != null ? { delay: times.splashAt, was: previous!.color } : null,
    shout: shoutToShow(previous, game),
    reaction: outcome && times?.resultAt != null ? { ...outcome, delay: times.resultAt } : null,
    drawShout: mostDrawn > 1 && times?.drawShoutAt != null ? { mark: `+${mostDrawn}`, delay: times.drawShoutAt } : null,
    trap: times?.trapAt != null ? { seat: game.lastAction!.sprung!, count: trapped, delay: times.trapAt } : null,
    turnHold: turnHold(),
    handMoves: handMoves(),
    draws: drawFlights,
  };
}

import type { CardKind } from './index';

export const FLIGHT_MS = 350;
export const STEP_MS = 700;
export const REVEAL_MS = 1000;
export const SKIP_HOLD_MS = 600;
export const SPIN_MS = 600;
export const DRAW_GAP_MS = 120;
export const DEAL_GAP_MS = 60;
export const HAND_SIZE = 7;
export const RESULT_DELAY_MS = 1500;
export const TURN_BAR_DELAY_MS = 5000;
export const COUNTDOWN_MS = 4000;
export const COUNTDOWN_STEP_MS = 1000;
export const JUMP_IN_MS = 1500;
export const FORCED_DRAW_MS = 2 * JUMP_IN_MS;
export const CHALLENGE_RESULT_MS = 1100;
export const HANDS_FLIGHT_MS = 650;
export const FUSE_MS = 450;
export const SPLASH_MS = 800;
export const TRAP_CARDS = 2;
export const TRAP_SNAP_MS = 300;
export const TRAP_SHOUT_MS = 1100;

export type Moment = { trap?: number } & (
  | { type: 'deal'; seats: number }
  | { type: 'draw'; count?: number }
  | { type: 'catch'; count?: number }
  | { type: 'challenge'; count: number }
  | { type: 'play'; kind: CardKind; draws: number; reveal: boolean; blast?: number }
);

export interface Timeline {
  revealAt: number | null;
  skipAt: number | null;
  spinAt: number | null;
  victimAt: number | null;
  drawShoutAt: number | null;
  resultAt: number | null;
  handsAt: number | null;
  blastAt: number | null;
  splashAt: number | null;
  trapAt: number | null;
  trapDrawsAt: number | null;
  drawsAt: number;
  endsAt: number;
}

const flightsEnd = (start: number, count: number, gap: number) => start + Math.max(0, count - 1) * gap + FLIGHT_MS;

export function timeline(moment: Moment): Timeline {
  const { trap } = moment;
  if (!trap) return untrapped(moment);
  const drawn = untrapped(
    moment.type === 'play'
      ? { ...moment, draws: Math.max(0, moment.draws - trap) }
      : moment.type === 'deal'
        ? moment
        : { ...moment, count: Math.max(0, (moment.count ?? 1) - trap) },
  );
  const trapDrawsAt = drawn.endsAt + TRAP_SHOUT_MS;
  return { ...drawn, trapAt: drawn.endsAt, trapDrawsAt, endsAt: flightsEnd(trapDrawsAt, trap, DRAW_GAP_MS) };
}

function untrapped(moment: Moment): Timeline {
  const quiet = {
    revealAt: null,
    skipAt: null,
    spinAt: null,
    victimAt: null,
    drawShoutAt: null,
    resultAt: null,
    handsAt: null,
    blastAt: null,
    splashAt: null,
    trapAt: null,
    trapDrawsAt: null,
  };
  switch (moment.type) {
    case 'deal':
      return { ...quiet, drawsAt: 0, endsAt: flightsEnd(0, moment.seats * HAND_SIZE, DEAL_GAP_MS) };
    case 'draw':
      return { ...quiet, drawsAt: 0, endsAt: flightsEnd(0, moment.count ?? 1, DRAW_GAP_MS) };
    case 'catch':
      return { ...quiet, drawShoutAt: STEP_MS, drawsAt: 2 * STEP_MS, endsAt: flightsEnd(2 * STEP_MS, moment.count ?? 2, DRAW_GAP_MS) };
    case 'challenge': {
      const drawsAt = CHALLENGE_RESULT_MS + STEP_MS;
      return {
        ...quiet,
        resultAt: CHALLENGE_RESULT_MS,
        drawShoutAt: CHALLENGE_RESULT_MS,
        drawsAt,
        endsAt: flightsEnd(drawsAt, moment.count, DRAW_GAP_MS),
      };
    }
    case 'play': {
      const landed = FLIGHT_MS;
      const revealAt = moment.reveal ? landed : null;
      const settled = landed + (moment.reveal ? REVEAL_MS : 0);
      if (moment.kind === 'tnt') {
        const blastAt = landed + FUSE_MS;
        return { ...quiet, blastAt, drawsAt: blastAt, endsAt: flightsEnd(blastAt, moment.blast ?? 0, DRAW_GAP_MS) };
      }
      if (moment.kind === 'paint') return { ...quiet, splashAt: landed, drawsAt: landed, endsAt: landed + SPLASH_MS };
      if (moment.draws > 0) {
        const drawShoutAt = settled + STEP_MS;
        const drawsAt = drawShoutAt + STEP_MS;
        return { ...quiet, revealAt, victimAt: settled, drawShoutAt, drawsAt, endsAt: flightsEnd(drawsAt, moment.draws, DRAW_GAP_MS) };
      }
      if (moment.kind === 'skip') return { ...quiet, skipAt: landed, drawsAt: landed, endsAt: landed + SKIP_HOLD_MS };
      if (moment.kind === 'reverse') return { ...quiet, spinAt: landed, drawsAt: landed, endsAt: landed + SPIN_MS };
      if (moment.kind === 'swap' || moment.kind === 'twist')
        return { ...quiet, handsAt: landed, drawsAt: landed, endsAt: landed + HANDS_FLIGHT_MS };
      return { ...quiet, revealAt, drawsAt: settled, endsAt: settled };
    }
  }
}
export const BOT_DELAY_MS: [number, number] = [2000, 2800];

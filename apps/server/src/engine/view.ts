import type { GameView } from '@lastcard/shared';
import { legalMoves, topCard, type GameState } from './game';

export function gameViewFor(state: GameState, seat: number): GameView {
  const moves = legalMoves(state, seat);
  const can = (type: string) => moves.some(m => m.type === type);
  return {
    hand: state.hands[seat],
    counts: state.hands.map(h => h.length),
    top: topCard(state),
    color: state.color,
    turn: state.turn,
    direction: state.direction,
    drawPileCount: state.drawPile.length,
    pendingDraw: state.pendingDraw,
    traps: state.traps.length,
    winner: state.winner,
    lastAction: state.lastAction,
    playable: [...new Set(moves.flatMap(m => (m.type === 'play' ? [m.cardId] : [])))],
    jumpIn: moves.flatMap(m => (m.type === 'jumpIn' ? [m.cardId] : [])),
    canDraw: can('draw'),
    canPass: can('pass'),
    drawnCardId: state.turn === seat ? state.drawnCardId : null,
    canCallLast: can('callLast'),
    canCatch: can('catch'),
    canChallenge: can('challenge'),
  };
}

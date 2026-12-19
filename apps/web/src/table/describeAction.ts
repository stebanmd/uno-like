import type { LastAction, SeatView } from '@lastcard/shared';
import { cardLabel } from '../cards/cardLabel';

export function describeAction(action: LastAction, seats: SeatView[]): string {
  const who = seats[action.seat]?.name ?? 'Someone';
  switch (action.move) {
    case 'play':
      if (action.card?.kind === 'swap' && action.target !== undefined)
        return `${who} swapped hands with ${seats[action.target]?.name ?? 'someone'}`;
      if (action.card?.kind === 'twist') return `${who} played a twist: every hand moved on`;
      return `${who} played ${action.card ? cardLabel(action.card) : 'a card'}`;
    case 'draw':
      return action.count ? `${who} drew ${action.count} cards` : `${who} drew a card`;
    case 'pass':
      return `${who} kept their card`;
    case 'callLast':
      return `${who} called LAST CARD!`;
    case 'catch':
      return `${who} caught ${seats[action.target ?? -1]?.name ?? 'someone'}: +2 cards`;
    case 'challenge': {
      const target = seats[action.target ?? -1]?.name ?? 'someone';
      return action.bluff
        ? `${who} caught ${target} bluffing: ${target} draws ${action.count}`
        : `${who} challenged ${target} and lost: +${action.count} cards`;
    }
  }
}

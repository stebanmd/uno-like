import type { LastAction, SeatView } from '@lastcard/shared';
import { cardLabel } from '../cards/cardLabel';

export function describeAction(action: LastAction, seats: SeatView[]): string {
  const who = seats[action.seat]?.name ?? 'Someone';
  switch (action.move) {
    case 'play':
      return `${who} played ${action.card ? cardLabel(action.card) : 'a card'}`;
    case 'draw':
      return action.count ? `${who} drew ${action.count} cards` : `${who} drew a card`;
    case 'pass':
      return `${who} kept their card`;
    case 'callLast':
      return `${who} called LAST CARD!`;
    case 'catch':
      return `${who} caught ${seats[action.target ?? -1]?.name ?? 'someone'}: +2 cards`;
  }
}

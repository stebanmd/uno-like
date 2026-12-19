import { type CSSProperties, useState } from 'react';
import type { Card as CardData, CardKind } from '@lastcard/shared';
import { Card } from '../cards/Card';
import styles from './FloatingCards.module.css';

const FLOATING: CardData[] = [
  { id: -1, kind: 'number', color: 'red', value: 7 },
  { id: -2, kind: 'reverse', color: 'blue', value: null },
  { id: -3, kind: 'draw2', color: 'green', value: null },
  { id: -4, kind: 'skip', color: 'yellow', value: null },
];

interface Props {
  onCardClick?: (card: CardData) => void;
  fallen?: boolean;
  hits?: readonly (CardKind | 'wins')[];
}

export const cardsFallen = { untilReload: false };

export function FloatingCards({ onCardClick, fallen = false, hits = [] }: Props) {
  const [fellOnAnotherScreen] = useState(cardsFallen.untilReload);
  if (fellOnAnotherScreen) return null;
  return (
    <div className={styles.floating} data-clickable={onCardClick ? true : undefined} data-fallen={fallen || undefined}>
      {FLOATING.map(card => (
        <div
          key={card.id}
          className={styles.float}
          style={{ '--hits': hits.filter(kind => kind === card.kind).length } as CSSProperties}
          aria-hidden="true"
          onClick={() => onCardClick?.(card)}
        >
          <Card card={card} />
        </div>
      ))}
    </div>
  );
}

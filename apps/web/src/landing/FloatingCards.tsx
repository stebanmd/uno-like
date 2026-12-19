import type { Card as CardData } from '@lastcard/shared';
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
}

export function FloatingCards({ onCardClick, fallen = false }: Props) {
  return (
    <div className={styles.floating} data-clickable={onCardClick ? true : undefined} data-fallen={fallen || undefined}>
      {FLOATING.map(card => (
        <div key={card.id} className={styles.float} aria-hidden="true" onClick={() => onCardClick?.(card)}>
          <Card card={card} />
        </div>
      ))}
    </div>
  );
}

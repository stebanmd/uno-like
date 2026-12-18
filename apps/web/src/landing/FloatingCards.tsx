import type { Card as CardData } from '@lastcard/shared';
import { Card } from '../cards/Card';
import styles from './FloatingCards.module.css';

const FLOATING: CardData[] = [
  { id: -1, kind: 'number', color: 'red', value: 7 },
  { id: -2, kind: 'reverse', color: 'blue', value: null },
  { id: -3, kind: 'draw2', color: 'green', value: null },
  { id: -4, kind: 'skip', color: 'yellow', value: null },
];

export function FloatingCards() {
  return (
    <div className={styles.floating} aria-hidden="true">
      {FLOATING.map(card => (
        <div key={card.id} className={styles.float}>
          <Card card={card} />
        </div>
      ))}
    </div>
  );
}

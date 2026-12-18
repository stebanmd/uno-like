import type { Card as CardData, Rules } from '@lastcard/shared';
import type { CSSProperties, ReactNode } from 'react';
import { Card } from '../cards/Card';
import styles from './RuleIcons.module.css';

const draw2 = (color: 'yellow' | 'blue' | 'red' | 'green'): CardData => ({ id: 0, kind: 'draw2', color, value: null });
const wild4: CardData = { id: 0, kind: 'wild4', color: null, value: null };

function Fan({ cards, tilt, step = 0 }: { cards: (CardData | null)[]; tilt: number; step?: number }) {
  return (
    <span className={styles.fan} style={{ '--step': `${step}px` } as CSSProperties}>
      {cards.map((card, i) => (
        <span key={i} style={{ '--angle': `${(i - (cards.length - 1) / 2) * tilt}deg`, '--i': i } as CSSProperties}>
          <Card card={card} />
        </span>
      ))}
    </span>
  );
}

export const RULE_ICONS: Record<keyof Rules, ReactNode> = {
  stacking: (
    <span className={`${styles.icon} ${styles.stack}`}>
      <Fan cards={[wild4, wild4]} tilt={20} step={5} />
      <Fan cards={[draw2('yellow'), draw2('green')]} tilt={32} step={-6} />
    </span>
  ),
  drawUntilMatch: (
    <span className={`${styles.icon} ${styles.table}`}>
      <span className={styles.pile}>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} style={{ '--i': i } as CSSProperties}>
            <Card card={null} />
          </span>
        ))}
      </span>
    </span>
  ),
};

import type { Card as CardData } from '@lastcard/shared';
import styles from './Card.module.css';

const GLYPHS = { skip: '⊘', reverse: '⇄', draw2: '+2', wild: '★', wild4: '+4' };

function glyph(card: CardData): string {
  return card.kind === 'number' ? String(card.value) : GLYPHS[card.kind];
}

export function Card({ card }: { card: CardData | null }) {
  if (!card) {
    return (
      <div className={styles.card} data-color="back" aria-hidden="true">
        <span className={styles.badge}>
          <span className={styles.fan}>
            <i />
            <i />
            <i />
          </span>
        </span>
      </div>
    );
  }
  const g = glyph(card);
  return (
    <div className={styles.card} data-color={card.color ?? 'wild'} data-kind={card.kind} aria-hidden="true">
      <span className={`${styles.corner} ${styles.topLeft}`}>{g}</span>
      <span className={styles.glyph} data-wide={g.length > 1 || undefined}>
        {g}
      </span>
      <span className={`${styles.corner} ${styles.bottomRight}`}>{g}</span>
    </div>
  );
}

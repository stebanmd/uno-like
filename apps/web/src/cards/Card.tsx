import type { Card as CardData } from '@lastcard/shared';
import type { ReactNode } from 'react';
import styles from './Card.module.css';

const SWAP = (
  <svg className={styles.symbol} viewBox="0 0 24 24">
    <circle cx="5" cy="4.4" r="2.4" />
    <path d="M1.4 11.8A3.6 3.6 0 0 1 8.6 11.8Z" />
    <circle cx="19" cy="12.6" r="2.4" />
    <path d="M15.4 20A3.6 3.6 0 0 1 22.6 20Z" />
    <path className={styles.arrow} d="M10.6 4.6L14.8 8.8M14.8 5.6V8.8H11.6" />
    <path className={styles.arrow} d="M13.4 19.4L9.2 15.2M9.2 18.4V15.2H12.4" />
  </svg>
);

const TWIST = (
  <svg className={`${styles.symbol} ${styles.thin}`} viewBox="0 0 24 24">
    <path className={styles.arrow} d="M3.4 12A8.6 8.6 0 0 1 18.4 6.2" />
    <path className={styles.arrow} d="M5.9 12A6.1 6.1 0 0 1 16.6 8" />
    <path d="M20.4 2.6L20.2 9.8L13.2 9.6Z" />
    <path className={styles.arrow} d="M20.6 12A8.6 8.6 0 0 1 5.6 17.8" />
    <path className={styles.arrow} d="M18.1 12A6.1 6.1 0 0 1 7.4 16" />
    <path d="M3.6 21.4L3.8 14.2L10.8 14.4Z" />
  </svg>
);

const GLYPHS = { skip: '⊘', reverse: '⇄', draw2: '+2', swap: SWAP, twist: TWIST, wild: '★', wild4: '+4' };

function glyph(card: CardData): ReactNode {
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
  const corners = card.kind !== 'swap';
  return (
    <div className={styles.card} data-color={card.color ?? 'wild'} data-kind={card.kind} aria-hidden="true">
      {corners && <span className={`${styles.corner} ${styles.topLeft}`}>{g}</span>}
      <span className={styles.glyph} data-wide={(typeof g === 'string' && g.length > 1) || undefined}>
        {g}
      </span>
      {corners && <span className={`${styles.corner} ${styles.bottomRight}`}>{g}</span>}
    </div>
  );
}

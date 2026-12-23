import { isChaotic, type Card as CardData } from '@lastcard/shared';
import type { ReactNode } from 'react';
import styles from './Card.module.css';
import trapArt from './trap-card.webp';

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

const TNT = (
  <svg className={styles.symbol} viewBox="0 0 24 24">
    <g transform="rotate(-38 9.5 15)">
      <rect x="3.5" y="12.4" width="12" height="5.2" rx="1.3" />
      <rect className={styles.hot} x="6.6" y="12.4" width="1.6" height="5.2" />
      <rect className={styles.hot} x="10.8" y="12.4" width="1.6" height="5.2" />
    </g>
    <path className={styles.fuse} d="M14.3 11.2C15.6 10.4 15.2 8.6 16.6 7.9" />
    <circle className={styles.spark} cx="17.6" cy="6.9" r="1.5" />
    <path className={styles.sparks} d="M17.6 3.4V1.8M20.6 4.4L21.8 3.2M21.2 7.2H22.8M20.4 10L21.4 11.2M14.6 4.2L13.6 3M17.6 10.4V11.4" />
    <circle className={styles.spark} cx="13" cy="6.6" r="0.6" />
    <circle className={styles.spark} cx="22.4" cy="9" r="0.55" />
    <circle className={styles.spark} cx="19.8" cy="1.6" r="0.55" />
  </svg>
);

export const TRAP = (
  <svg className={styles.symbol} viewBox="0 0 24 24">
    <path
      fillRule="evenodd"
      d="M2.6 12L3 8.2L4.4 9.4L5.8 6.4L7.2 8.2L8.8 5.2L10.4 7.4L10.8 7.2A1.3 1.3 0 0 1 13.2 7.2L13.6 7.4L15.2 5.2L16.8 8.2L18.2 6.4L19.6 9.4L21 8.2L21.4 12C21.4 14.8 17 16.6 12 16.6C7 16.6 2.6 14.8 2.6 12ZM4.2 11.2C6 8.9 9 8.4 12 8.4C15 8.4 18 8.9 19.8 11.2L18.6 12.6L17.6 10.4L16.4 13.6L14.8 10.8L13.4 14.2L10.6 14.2L9.2 10.8L7.6 13.6L6.4 10.4L5.4 12.6Z"
    />
    <rect x="11.6" y="8.2" width="0.8" height="2.4" />
    <rect x="11.5" y="11.8" width="1" height="2.6" />
    <ellipse className={styles.hot} cx="12" cy="11.3" rx="2.1" ry="1.35" />
    <circle className={styles.ring} cx="12" cy="16.9" r="1.5" />
    <circle className={styles.hole} cx="12" cy="16.9" r="0.6" />
  </svg>
);

const PAINT = (
  <svg className={styles.symbol} viewBox="0 0 24 24">
    <path className={styles.handle} d="M4.6 8C4.6 0 19.4 0 19.4 8" />
    <path className={styles.metal} d="M4.6 8H19.4L17.8 21.5Q12 23.5 6.2 21.5Z" />
    <ellipse className={styles.rim} cx="12" cy="8" rx="7.4" ry="2.2" />
    <path d="M4.8 8.4C5 10 6 10.4 6.8 10.6V14.4a1.3 1.3 0 0 0 2.6 0V11C11 11.4 12.6 11.3 13.8 11V17.2a1.4 1.4 0 0 0 2.8 0V10.6C18.2 10.2 19.2 9.4 19.2 8.4Z" />
  </svg>
);

const GLYPHS = {
  skip: '⊘',
  reverse: '⇄',
  draw2: '+2',
  swap: SWAP,
  twist: TWIST,
  tnt: TNT,
  trap: TRAP,
  paint: PAINT,
  wild: '★',
  wild4: '+4',
};

function glyph(card: CardData): ReactNode {
  return card.kind === 'number' ? String(card.value) : GLYPHS[card.kind];
}

export function Card({ card, painted }: { card: CardData | null; painted?: boolean }) {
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
    <div
      className={styles.card}
      data-color={painted ? 'white' : (card.color ?? (isChaotic(card) ? 'chaos' : 'wild'))}
      data-kind={card.kind}
      aria-hidden="true"
    >
      {corners && <span className={`${styles.corner} ${styles.topLeft}`}>{g}</span>}
      <span className={styles.glyph} data-wide={(typeof g === 'string' && g.length > 1) || undefined}>
        {card.kind === 'trap' ? <img className={styles.trapArt} src={trapArt} alt="" /> : g}
      </span>
      {corners && <span className={`${styles.corner} ${styles.bottomRight}`}>{g}</span>}
    </div>
  );
}

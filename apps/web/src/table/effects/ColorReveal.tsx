import { COLORS, type Color } from '@lastcard/shared';
import type { CSSProperties } from 'react';
import { colorName } from '../../cards/cardLabel';
import styles from '../ColorCross.module.css';

interface Props {
  color: Color;
  delay: number;
  onDone: () => void;
}

export function ColorReveal({ color, delay, onDone }: Props) {
  return (
    <div
      className={`${styles.cross} ${styles.reveal}`}
      style={{ '--delay': `${delay}ms` } as CSSProperties}
      aria-hidden="true"
      data-testid="color-reveal"
      onAnimationEnd={e => e.target === e.currentTarget && onDone()}
    >
      {COLORS.map(petal => (
        <span key={petal} className={styles.petal} data-color={petal} data-chosen={petal === color} />
      ))}
      <span className={styles.crossCentre} data-color={color}>
        <span className={styles.crossName}>{colorName(color)}</span>
      </span>
      <span className={styles.revealCursor} data-color={color} />
    </div>
  );
}

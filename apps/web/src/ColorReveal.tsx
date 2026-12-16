import { COLORS, type Color } from '@lastcard/shared';
import type { CSSProperties } from 'react';
import { colorName } from './cardLabel';
import styles from './Table.module.css';

interface Props {
  color: Color;
  delay: number;
  onDone: () => void;
}

export function ColorReveal({ color, delay, onDone }: Props) {
  return (
    <div
      className={`${styles.cross} ${styles.reveal}`}
      style={{ animationDelay: `${delay}ms` } as CSSProperties}
      aria-hidden="true"
      data-testid="color-reveal"
      onAnimationEnd={e => e.target === e.currentTarget && onDone()}
    >
      {COLORS.map(petal => (
        <span key={petal} className={styles.petal} data-color={petal} data-chosen={petal === color} />
      ))}
      <span className={styles.crossCentre} data-color={color}>
        {colorName(color)}
      </span>
    </div>
  );
}

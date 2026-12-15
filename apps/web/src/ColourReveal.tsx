import type { Color } from '@lastcard/shared';
import type { CSSProperties } from 'react';
import { COLORS, colourName } from './ColorPicker';
import styles from './Table.module.css';

interface Props { colour: Color; delay: number; onDone: () => void }

export function ColourReveal({ colour, delay, onDone }: Props) {
  return (
    <div
      className={`${styles.cross} ${styles.reveal}`}
      style={{ animationDelay: `${delay}ms` } as CSSProperties}
      aria-hidden="true"
      data-testid="colour-reveal"
      onAnimationEnd={e => e.target === e.currentTarget && onDone()}
    >
      {COLORS.map(color => <span key={color} className={styles.petal} data-color={color} data-chosen={color === colour} />)}
      <span className={styles.crossCentre} data-color={colour}>{colourName(colour)}</span>
    </div>
  );
}

import { COLORS, type Color } from '@lastcard/shared';
import { useState } from 'react';
import { colorName } from './cardLabel';
import styles from './Table.module.css';

interface Props {
  onPick: (color: Color) => void;
  onCancel: () => void;
}

export function ColorPicker({ onPick, onCancel }: Props) {
  const [active, setActive] = useState<Color>('red');

  return (
    <div
      role="presentation"
      className={styles.backdrop}
      onClick={e => e.target === e.currentTarget && onCancel()}
      onKeyDown={e => e.key === 'Escape' && onCancel()}
    >
      <div role="dialog" aria-modal="true" aria-label="Choose a color" className={styles.sheet} tabIndex={-1}>
        <h2>Choose a color</h2>
        <div className={styles.cross}>
          {COLORS.map((color, i) => (
            <button
              key={color}
              className={styles.petal}
              data-color={color}
              data-active={color === active}
              aria-label={colorName(color)}
              autoFocus={i === 0}
              onMouseEnter={e => e.currentTarget.focus()}
              onFocus={() => setActive(color)}
              onClick={() => onPick(color)}
            />
          ))}
          <span className={styles.crossCentre} data-color={active} data-testid="cross-centre">
            {colorName(active)}
          </span>
        </div>
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

import type { Color } from '@lastcard/shared';
import { useEffect, useState } from 'react';
import styles from './Table.module.css';

export const COLORS: Color[] = ['red', 'yellow', 'green', 'blue'];
export const colourName = (color: Color) => color[0].toUpperCase() + color.slice(1);

interface Props { onPick: (color: Color) => void; onCancel: () => void }

export function ColorPicker({ onPick, onCancel }: Props) {
  const [active, setActive] = useState<Color>('red');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className={styles.backdrop} onClick={onCancel}>
      <div role="dialog" aria-modal="true" aria-label="Choose a colour" className={styles.sheet} onClick={e => e.stopPropagation()}>
        <h2>Choose a colour</h2>
        <div className={styles.cross}>
          {COLORS.map((color, i) => (
            <button
              key={color}
              className={styles.petal}
              data-color={color}
              data-active={color === active}
              aria-label={colourName(color)}
              autoFocus={i === 0}
              onMouseEnter={e => e.currentTarget.focus()}
              onFocus={() => setActive(color)}
              onClick={() => onPick(color)}
            />
          ))}
          <span className={styles.crossCentre} data-color={active} data-testid="cross-centre">{colourName(active)}</span>
        </div>
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

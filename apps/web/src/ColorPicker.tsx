import type { Color } from '@lastcard/shared';
import { useEffect } from 'react';
import styles from './Table.module.css';

const COLORS: Color[] = ['red', 'yellow', 'green', 'blue'];

interface Props { onPick: (color: Color) => void; onCancel: () => void }

export function ColorPicker({ onPick, onCancel }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className={styles.backdrop} onClick={onCancel}>
      <div role="dialog" aria-modal="true" aria-label="Choose a colour" className={styles.sheet} onClick={e => e.stopPropagation()}>
        <h2>Choose a colour</h2>
        <div className={styles.swatches}>
          {COLORS.map((color, i) => (
            <button key={color} data-color={color} autoFocus={i === 0} onClick={() => onPick(color)}>
              {color[0].toUpperCase() + color.slice(1)}
            </button>
          ))}
        </div>
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

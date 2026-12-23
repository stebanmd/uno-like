import { COLORS, type Color } from '@lastcard/shared';
import { useEffect, useRef, useState } from 'react';
import { colorName } from '../cards/cardLabel';
import cross from './ColorCross.module.css';
import sheetStyles from './Sheet.module.css';

interface Props {
  onPick: (color: Color) => void;
  onCancel: () => void;
}

export function ColorPicker({ onPick, onCancel }: Props) {
  const [active, setActive] = useState<Color | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => sheet.current?.focus(), []);

  return (
    <div
      role="presentation"
      className={sheetStyles.backdrop}
      onClick={e => e.target === e.currentTarget && onCancel()}
      onKeyDown={e => e.key === 'Escape' && onCancel()}
    >
      <div role="dialog" aria-modal="true" aria-label="Choose a color" ref={sheet} className={sheetStyles.sheet} tabIndex={-1}>
        <h2>Choose a color</h2>
        <div className={cross.cross} data-arrows="cross">
          {COLORS.map(color => (
            <button
              key={color}
              className={cross.petal}
              data-color={color}
              data-active={color === active}
              aria-label={colorName(color)}
              onMouseEnter={e => e.currentTarget.focus()}
              onFocus={() => setActive(color)}
              onClick={() => onPick(color)}
            />
          ))}
          {active && (
            <span className={cross.crossCentre} data-color={active} data-testid="cross-centre">
              {colorName(active)}
            </span>
          )}
        </div>
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

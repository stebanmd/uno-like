import type { Card as CardData } from '@lastcard/shared';
import type { CSSProperties } from 'react';
import { Card } from '../cards/Card';
import { Logo } from './Logo';
import styles from './SocialPreview.module.css';

const FAN: [CardData, string][] = [
  [{ id: -1, kind: 'number', color: 'red', value: 3 }, '-22deg'],
  [{ id: -2, kind: 'number', color: 'yellow', value: 2 }, '-7deg'],
  [{ id: -3, kind: 'number', color: 'green', value: 1 }, '7deg'],
  [{ id: -4, kind: 'wild', color: null, value: null }, '22deg'],
];

export function SocialPreview() {
  return (
    <div className={styles.preview} data-testid="social-preview">
      <div className={styles.brand}>
        <div className={styles.logo}>
          <Logo />
        </div>
        <p className={styles.tagline}>Join my game</p>
      </div>
      <div className={styles.fan}>
        {FAN.map(([card, rotation]) => (
          <div key={card.id} style={{ '--r': rotation } as CSSProperties}>
            <Card card={card} />
          </div>
        ))}
      </div>
    </div>
  );
}

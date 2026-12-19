import type { Card as CardData } from '@lastcard/shared';
import { useEffect, useState, type CSSProperties } from 'react';
import { Card } from '../cards/Card';
import { cardLabel } from '../cards/cardLabel';
import styles from './JumpInButton.module.css';

interface Props {
  card: CardData;
  msLeft: number;
  onJump: () => void;
}

export function JumpInButton({ card, msLeft, onJump }: Props) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setOpen(false), msLeft);
    return () => clearTimeout(timer);
  }, [msLeft]);
  if (!open) return null;
  return (
    <button className={styles.jumpIn} aria-label={`Jump in with ${cardLabel(card)}`} onClick={onJump}>
      <svg className={styles.ring} viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="46" pathLength="100" style={{ animationDuration: `${msLeft}ms` } as CSSProperties} />
      </svg>
      <span className={styles.card} aria-hidden="true">
        <Card card={card} />
      </span>
      <span className={styles.label}>Jump in</span>
    </button>
  );
}

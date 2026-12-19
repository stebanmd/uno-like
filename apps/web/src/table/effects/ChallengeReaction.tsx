import { useEffect, useState } from 'react';
import styles from './ChallengeReaction.module.css';

interface Props {
  bluff: boolean;
  delay: number;
  onDone: () => void;
}

export function ChallengeReaction({ bluff, delay, onDone }: Props) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);
  if (!shown) return null;
  return bluff ? (
    <svg
      className={styles.fear}
      viewBox="0 0 90 30"
      aria-hidden="true"
      data-reaction="shake"
      data-testid="challenge-reaction"
      onAnimationEnd={e => e.target === e.currentTarget && onDone()}
    >
      <path d="M14 26 q-4 -6 0 -11 q4 -5 0 -11" />
      <path d="M32 24 q-3 -5 0 -10 q3 -5 0 -10" />
      <path d="M58 24 q3 -5 0 -10 q-3 -5 0 -10" />
      <path d="M76 26 q4 -6 0 -11 q-4 -5 0 -11" />
    </svg>
  ) : (
    <svg
      className={styles.joy}
      viewBox="0 0 40 40"
      aria-hidden="true"
      data-reaction="bounce"
      data-testid="challenge-reaction"
      onAnimationEnd={e => e.target === e.currentTarget && onDone()}
    >
      <path d="M31 21 L29 6" />
      <path d="M26 26 L12 12" />
      <path d="M21 31 L6 29" />
    </svg>
  );
}

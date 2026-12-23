import type { CSSProperties } from 'react';
import styles from './Splash.module.css';

interface Props {
  delay: number;
  onDone: () => void;
}

export function Splash({ delay, onDone }: Props) {
  return (
    <svg
      className={styles.splash}
      viewBox="0 0 100 100"
      style={{ animationDelay: `${delay}ms` } as CSSProperties}
      aria-hidden="true"
      data-testid="splash"
      onAnimationEnd={e => e.target === e.currentTarget && onDone()}
    >
      <path d="M50 22C57 22 56 34 62 36C68 38 76 24 83 31C89 38 74 45 77 51C80 57 95 54 93 63C91 72 76 63 71 68C66 73 75 87 65 89C57 91 58 75 51 74C44 73 40 90 31 86C23 82 37 70 32 65C27 60 9 70 7 60C5 51 24 53 24 46C24 39 10 31 18 25C25 19 33 37 40 35C46 33 43 22 50 22Z" />
      <circle cx="33" cy="11" r="5" />
      <circle cx="66" cy="9" r="3.5" />
      <circle cx="95" cy="44" r="3" />
      <circle cx="84" cy="85" r="4.5" />
      <circle cx="14" cy="83" r="3.5" />
      <circle cx="5" cy="39" r="2.5" />
    </svg>
  );
}

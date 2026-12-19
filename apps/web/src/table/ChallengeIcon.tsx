import type { CSSProperties } from 'react';
import { BURST } from './CatchIcon';
import styles from './ChallengeIcon.module.css';

function Glove({ transform, fill, cuff, laced }: { transform: string; fill: string; cuff: string; laced?: boolean }) {
  return (
    <g transform={transform} style={{ '--fill': fill, '--cuff': cuff } as CSSProperties}>
      <path className={styles.glove} d="M5 25 C0 15 4 2 16 1 C28 0 33 8 33 18 C33 26 30 31 28 34 L10 34 C8 31 6 28 5 25 Z" />
      <path className={styles.glove} d="M5 25 C1 21 2 13 9 12 C14 12 16 17 15 23 C13 26 9 27 5 25 Z" />
      <path className={styles.shine} d="M13 7 C17 5 23 5 27 8" />
      <rect className={styles.cuff} x="8" y="33" width="21" height="13" rx="2.5" />
      {laced && <path className={styles.lace} d="M19 35 L17 45 M14 37 L21 39 M13 41 L20 43" />}
    </g>
  );
}

export function ChallengeIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 130 104" aria-hidden="true">
      <pattern id="challenge-dots" width="6" height="6" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1.8" />
      </pattern>
      <g transform="scale(1.25 1)">
        <polygon points={BURST} transform="translate(6 7)" fill="url(#challenge-dots)" />
        <polygon className={styles.burst} points={BURST} />
      </g>
      <g transform="translate(13 0)">
        <path className={styles.spark} d="M52 20 L52 26 M40 23 L43 28 M64 23 L61 28" />
        <Glove transform="translate(84 30) scale(-0.78 0.78) rotate(16 16 40)" fill="var(--blue)" cuff="#2c4bb0" />
        <Glove transform="translate(20 30) scale(0.78) rotate(16 16 40)" fill="var(--red)" cuff="#b8323a" laced />
      </g>
    </svg>
  );
}

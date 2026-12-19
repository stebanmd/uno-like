import styles from './CatchIcon.module.css';

export const BURST =
  '56,4 61,22 74,18 76,30 93,32 79,46 92,55 80,62 86,77 69,74 65,86 54,80 44,98 38,81 25,83 27,68 10,67 18,55 10,45 22,39 12,22 31,26 34,11 45,17';

export function CatchIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 104 104" aria-hidden="true">
      <pattern id="catch-dots" width="6" height="6" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1.8" />
      </pattern>
      <polygon points={BURST} transform="translate(7 7)" fill="url(#catch-dots)" />
      <polygon points={BURST} />
      <text x="50" y="52">
        !
      </text>
    </svg>
  );
}

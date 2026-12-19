import styles from './Logo.module.css';

const LAST_STROKE =
  'M98 14 C84 38 58 72 34 88 C22 96 10 96 12 90 C14 84 28 84 44 88 C60 92 80 91 93 84 M123 64 C117 56 98 60 94 76 C90 90 105 92 114 82 C118 77 122 70 125 61 C122 72 117 84 118 88 C119 92 126 90 130 84 C136 78 140 68 142 62 C150 72 154 86 140 90 C133 92 130 88 134 86 C144 88 154 86 160 80 C166 72 170 46 174 30 L166 84 C166 93 178 91 190 82';
const T_BAR = 'M154 50 C166 46 178 44 192 44';

export function Logo() {
  return (
    <h1 className={styles.title}>
      <svg className={styles.script} viewBox="0 0 200 90" role="img" aria-label="Last">
        <path d={LAST_STROKE} />
        <path d={T_BAR} />
      </svg>
      <span className={styles.card}>
        <span>C</span>
        <span>a</span>
        <span>r</span>
        <span>d</span>
      </span>
    </h1>
  );
}

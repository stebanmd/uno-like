import { Card } from '../cards/Card';
import styles from './LastCardIcon.module.css';

export function LastCardIcon() {
  return (
    <span className={styles.icon} aria-hidden="true">
      <Card card={null} />
      <span className={styles.balloon}>1</span>
    </span>
  );
}

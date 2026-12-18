import styles from './LeaveIcon.module.css';

export function LeaveIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14 4H7a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h7" />
      <path d="M11 12h10M18 9l3 3-3 3" />
    </svg>
  );
}

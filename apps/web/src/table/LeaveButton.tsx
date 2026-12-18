import { LeaveIcon } from './LeaveIcon';
import styles from './LeaveButton.module.css';

export function LeaveButton({ onClick, stuck }: { onClick: () => void; stuck?: boolean }) {
  return (
    <button className={styles.leave} data-stuck={stuck} aria-label="Leave" onClick={onClick}>
      <LeaveIcon />
    </button>
  );
}

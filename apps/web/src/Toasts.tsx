import { useEffect } from 'react';
import type { Notice } from './connection/useRoom';
import styles from './Toasts.module.css';

const SHOW_MS = 4000;

interface Props {
  notices: Notice[];
  onDismiss: (id: number) => void;
}

function Toast({ notice, onDismiss }: { notice: Notice; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(notice.id), SHOW_MS);
    return () => clearTimeout(timer);
  }, [notice.id, onDismiss]);
  return (
    <div role="status">
      <button type="button" className={styles.toast} onClick={() => onDismiss(notice.id)}>
        {notice.text}
      </button>
    </div>
  );
}

export function Toasts({ notices, onDismiss }: Props) {
  return (
    <div className={styles.toasts}>
      {notices.map(n => (
        <Toast key={n.id} notice={n} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

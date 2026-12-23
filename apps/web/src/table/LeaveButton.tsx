import { useEffect, useRef, useState } from 'react';
import { LeaveIcon } from './LeaveIcon';
import styles from './LeaveButton.module.css';

interface Props {
  onClick: () => void;
  stuck?: boolean;
  confirmShortcut?: boolean;
}

function ConfirmLeave({ onLeave, onStay }: { onLeave: () => void; onStay: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  return (
    <dialog ref={dialog} className={styles.confirm} aria-label="Leave the game?" data-arrows onCancel={onStay} onClose={onStay}>
      <h2>Leave the game?</h2>
      <button className="primary" onClick={() => dialog.current?.close()}>
        Stay
      </button>
      <button onClick={onLeave}>Leave game</button>
    </dialog>
  );
}

export function LeaveButton({ onClick, stuck, confirmShortcut }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    const element = button.current!;
    const ask = (e: Event) => {
      if (!confirmShortcut) return;
      e.preventDefault();
      setAsking(true);
    };
    element.addEventListener('shortcut', ask);
    return () => element.removeEventListener('shortcut', ask);
  }, [confirmShortcut]);
  return (
    <>
      <button ref={button} className={styles.leave} data-stuck={stuck} aria-label="Leave" aria-keyshortcuts="Escape" onClick={onClick}>
        <LeaveIcon />
      </button>
      {asking && <ConfirmLeave onLeave={onClick} onStay={() => setAsking(false)} />}
    </>
  );
}

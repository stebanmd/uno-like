import { useEffect, useRef, useState } from 'react';
import { HouseRulesGuide } from './HouseRulesGuide';
import styles from './HouseRulesHelp.module.css';

function HelpModal({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  return (
    <dialog ref={dialog} className={styles.modal} aria-label="How house rules work" onClose={onClose}>
      <header>
        <h2>House rules</h2>
        <button aria-keyshortcuts="H" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </header>
      <HouseRulesGuide />
    </dialog>
  );
}

export function HouseRulesHelp({ stuck }: { stuck?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className={styles.help}
        data-stuck={stuck}
        aria-label="How house rules work"
        aria-keyshortcuts="H"
        onClick={() => setOpen(true)}
      >
        <span aria-hidden="true">?</span>
      </button>
      {open && <HelpModal onClose={() => setOpen(false)} />}
    </>
  );
}

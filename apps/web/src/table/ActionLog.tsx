import type { LastAction, SeatView } from '@lastcard/shared';
import { useLayoutEffect, useRef, useState } from 'react';
import { describeAction } from './describeAction';
import styles from './ActionLog.module.css';

const SHOWN = 3;

interface Props {
  action: LastAction | null;
  counts: number[];
  seats: SeatView[];
}

export function ActionLog({ action, counts, seats }: Props) {
  const key = JSON.stringify([action, counts]);
  const [log, setLog] = useState({ key: '', id: 0, entries: [] as { id: number; text: string }[] });
  if (log.key !== key) {
    const id = log.id + 1;
    setLog({ key, id, entries: action ? [...log.entries, { id, text: describeAction(action, seats) }].slice(-SHOWN) : [] });
  }
  const list = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    if (log.id === 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    list.current?.animate([{ translate: '0 1.4em' }, { translate: '0' }], { duration: 220, easing: 'ease-out' });
  }, [log.id]);
  return (
    <ol ref={list} className={styles.log} data-testid="action-log" aria-live="polite">
      {log.entries.map(entry => (
        <li key={entry.id}>{entry.text}</li>
      ))}
    </ol>
  );
}

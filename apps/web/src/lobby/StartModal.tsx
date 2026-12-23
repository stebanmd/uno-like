import { MIN_SEATS } from '@lastcard/shared';
import { useEffect, useRef } from 'react';
import styles from './StartModal.module.css';

interface Props {
  people: string[];
  bots: number;
  minBots: number;
  maxBots: number;
  onBotsChange: (bots: number) => void;
  onStart: () => void;
  onClose: () => void;
}

function note(people: number, bots: number, minBots: number, maxBots: number): string {
  if (minBots > 0)
    return `${people} joined, so at least ${minBots} ${minBots === 1 ? 'bot is' : 'bots are'} needed to reach ${MIN_SEATS} players.`;
  if (maxBots === 0) return 'The table is full.';
  return `${people + bots} players. Bots are optional.`;
}

export function StartModal({ people, bots, minBots, maxBots, onBotsChange, onStart, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} className={styles.modal} aria-label="Who's playing" data-arrows onClose={onClose}>
      <h2>Who's playing</h2>
      <ul className={styles.people} aria-label="People in the room">
        {people.map((name, i) => (
          <li key={i}>{name}</li>
        ))}
      </ul>
      <div className={styles.stepper}>
        <button aria-label="Fewer bots" disabled={bots <= minBots} onClick={() => onBotsChange(bots - 1)}>
          −
        </button>
        <p aria-live="polite">
          <strong>{bots}</strong> {bots === 1 ? 'bot' : 'bots'}
        </p>
        <button aria-label="More bots" disabled={bots >= maxBots} onClick={() => onBotsChange(bots + 1)}>
          +
        </button>
      </div>
      <p className={styles.note}>{note(people.length, bots, minBots, maxBots)}</p>
      <button className="primary" onClick={onStart}>
        Start game
      </button>
      <button onClick={() => dialog.current?.close()}>Back</button>
    </dialog>
  );
}

import { COUNTDOWN_MS, COUNTDOWN_STEP_MS, type Card as CardData } from '@lastcard/shared';
import { useEffect, useState, type AnimationEvent, type CSSProperties } from 'react';
import { playSfx } from '../audio/engine';
import { Card } from '../cards/Card';
import styles from './StartCountdown.module.css';

const FACES: CardData[] = [
  { id: -3, kind: 'number', color: 'red', value: 3 },
  { id: -2, kind: 'number', color: 'yellow', value: 2 },
  { id: -1, kind: 'number', color: 'green', value: 1 },
  { id: -4, kind: 'wild', color: null, value: null },
];
const GO = FACES.length - 1;
const SKIP: CardData = { id: -5, kind: 'skip', color: 'red', value: null };

interface Props {
  msLeft: number;
  onCancel?: () => void;
}

export function StartCountdown({ msLeft, onCancel }: Props) {
  const [elapsed] = useState(COUNTDOWN_MS - msLeft);

  useEffect(() => {
    const cues = FACES.map((_, i) => i * COUNTDOWN_STEP_MS - elapsed).map((delay, i) =>
      delay >= 0 ? setTimeout(() => playSfx(i === GO ? 'whistle' : 'tick'), delay) : undefined,
    );
    return () => cues.forEach(clearTimeout);
  }, [elapsed]);

  return (
    <div className={styles.overlay} role="status" aria-label="The game is starting">
      <div className={styles.stage}>
        {FACES.map((face, i) => (
          <div
            key={face.id}
            className={styles.slot}
            data-last={i === GO}
            style={{ '--delay': `${i * COUNTDOWN_STEP_MS - elapsed}ms` } as CSSProperties}
          >
            <div className={styles.flipper}>
              <div className={styles.back}>
                <Card card={null} />
              </div>
              <div className={styles.front}>
                <Card card={face} />
              </div>
            </div>
          </div>
        ))}
      </div>
      <p className={styles.caption} aria-hidden="true">
        Starting in…
      </p>
      {onCancel && <button onClick={onCancel}>Cancel</button>}
    </div>
  );
}

export function CountdownCancelled({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const cue = setTimeout(() => playSfx('cancel'), 0);
    return () => clearTimeout(cue);
  }, []);
  const finish = (event: AnimationEvent) => {
    if (event.target === event.currentTarget) onDone();
  };

  return (
    <div className={styles.overlay} role="status" aria-label="The start was cancelled">
      <div className={styles.stage}>
        <div className={styles.slot} style={{ '--delay': '0ms', '--duration': '1600ms' } as CSSProperties} onAnimationEnd={finish}>
          <div className={styles.flipper}>
            <div className={styles.back}>
              <Card card={null} />
            </div>
            <div className={styles.front}>
              <Card card={SKIP} />
            </div>
          </div>
        </div>
      </div>
      <p className={styles.caption} aria-hidden="true">
        Start cancelled
      </p>
    </div>
  );
}

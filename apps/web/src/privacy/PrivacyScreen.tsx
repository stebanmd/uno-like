import { useState } from 'react';
import landing from '../landing/Landing.module.css';
import { FloatingCards } from '../landing/FloatingCards';
import { LeaveButton } from '../table/LeaveButton';
import styles from './Privacy.module.css';

export function PrivacyScreen({ onBack, onClear }: { onBack: () => void; onClear: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <main className={landing.landing}>
      <FloatingCards />
      <LeaveButton onClick={onBack} stuck />
      <div className={landing.panel}>
        <h1 className={landing.statsTitle}>Privacy</h1>
        <div className={styles.details}>
          <h2>Saved in this browser</h2>
          <ul>
            <li>Your name and a random player ID</li>
            <li>The room you are in, so you can rejoin it</li>
            <li>Your house rules, the sound setting and whether key labels are shown</li>
            <li>Your wins, losses and rivals</li>
            <li>A solo game in progress, until you close the tab</li>
          </ul>
          <h2>Saved on the server</h2>
          <p>
            In rooms only, a game log with player names and moves. It is deleted automatically after 30 days, unless whoever runs the server
            changes that.
          </p>
          <p>Nothing is used for ads or tracking.</p>
        </div>
        {confirming ? (
          <>
            <p className={styles.warning}>Your name, settings and record will be erased from this browser. This cannot be undone.</p>
            <button className={styles.danger} onClick={onClear}>
              Yes, erase it
            </button>
            <button onClick={() => setConfirming(false)}>Cancel</button>
          </>
        ) : (
          <button onClick={() => setConfirming(true)}>Clear my data</button>
        )}
        <button className="primary" onClick={onBack}>
          Back
        </button>
      </div>
    </main>
  );
}

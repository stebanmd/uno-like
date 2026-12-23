import styles from './Privacy.module.css';

export function PrivacyNotice({ onDetails, onAccept }: { onDetails: () => void; onAccept: () => void }) {
  return (
    <section className={styles.notice} aria-label="Privacy notice">
      <p>
        This game saves your name, settings and results in this browser so it can remember you. No ads, no tracking.{' '}
        <button className={styles.link} onClick={onDetails}>
          What we save
        </button>
      </p>
      <button className="primary" onClick={onAccept}>
        OK
      </button>
    </section>
  );
}

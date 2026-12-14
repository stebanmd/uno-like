import styles from './Table.module.css';

export function TurnBar({ endsAt }: { endsAt: number }) {
  return (
    <div className={styles.turnBar} aria-hidden="true">
      <div key={endsAt} style={{ animationDuration: `${Math.max(0, endsAt - Date.now())}ms` }} />
    </div>
  );
}

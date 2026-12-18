import styles from './landing/Landing.module.css';
import type { Stats } from './stats';
import { LeaveButton } from './table/LeaveButton';

interface Props {
  stats: Stats;
  onBack: () => void;
}

export function StatsScreen({ stats, onBack }: Props) {
  const played = stats.wins + stats.losses;
  return (
    <main className={styles.landing}>
      <LeaveButton onClick={onBack} />
      <div className={styles.panel}>
        <h1 className={styles.statsTitle}>Your record</h1>
        {played === 0 ? (
          <p className={styles.noStats}>No games yet. Finish a round and your wins and losses will show up here.</p>
        ) : (
          <dl className={styles.stats}>
            <div>
              <dt>Played</dt>
              <dd>{played}</dd>
            </div>
            <div data-kind="wins">
              <dt>Wins</dt>
              <dd>{stats.wins}</dd>
            </div>
            <div data-kind="losses">
              <dt>Losses</dt>
              <dd>{stats.losses}</dd>
            </div>
            <div>
              <dt>Win rate</dt>
              <dd>{Math.round((stats.wins / played) * 100)}%</dd>
            </div>
          </dl>
        )}
        <button className="primary" onClick={onBack}>
          Back
        </button>
      </div>
    </main>
  );
}

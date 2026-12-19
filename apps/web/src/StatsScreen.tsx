import { useState } from 'react';
import styles from './landing/Landing.module.css';
import { FloatingCards } from './landing/FloatingCards';
import type { Rival, Stats } from './stats';
import { LeaveButton } from './table/LeaveButton';

interface Props {
  stats: Stats;
  rivals: Rival[];
  onBack: () => void;
}

const MAX_RIVALS = 5;

export function StatsScreen({ stats, rivals, onBack }: Props) {
  const played = stats.wins + stats.losses;
  const [showAll, setShowAll] = useState(false);
  const sorted = rivals.toSorted((a, b) => b.wins - a.wins || b.played - a.played);
  const topWinners = sorted.filter(rival => rival.wins > 0).slice(0, MAX_RIVALS);
  const ranking = showAll ? sorted : topWinners;
  const hasMore = sorted.length > topWinners.length;
  return (
    <main className={styles.landing}>
      <FloatingCards />
      <LeaveButton onClick={onBack} stuck />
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
        {played > 0 && sorted.length > 0 && (
          <section className={styles.rivals} aria-label="Rivals">
            <h2>Who challenges you</h2>
            {ranking.length === 0 && <p className={styles.noStats}>Nobody has beaten you yet.</p>}
            <ol>
              {ranking.map(rival => (
                <li key={`${rival.bot}:${rival.name}`} data-nemesis={rival === ranking[0] && rival.wins > 0}>
                  <span className={styles.rivalName}>
                    <span aria-hidden="true">{rival.bot ? '🤖' : '👤'}</span>
                    {rival.name}
                  </span>
                  <span className={styles.rivalCount}>
                    beat you {rival.wins} of {rival.played} {rival.played === 1 ? 'game' : 'games'}
                  </span>
                  <span className={styles.bar} aria-hidden="true">
                    <span style={{ width: `${(rival.wins / rival.played) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ol>
            {(hasMore || showAll) && (
              <button className={styles.showAll} onClick={() => setShowAll(!showAll)}>
                {showAll ? 'Show top winners' : 'Show all'}
              </button>
            )}
          </section>
        )}
        <button className="primary" onClick={onBack}>
          Back
        </button>
      </div>
    </main>
  );
}

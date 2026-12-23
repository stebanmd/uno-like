import type { ReactNode } from 'react';
import { NoRulesTile, RuleTile } from './RuleTile';
import { HOUSE_RULES, type HouseRule } from './rules';
import styles from './HouseRulesGuide.module.css';

export function HouseRulesGuide({ action }: { action?: (rule: HouseRule) => ReactNode }) {
  return (
    <div className={styles.guide}>
      <p>The host picks them before the game. They are shown in the lobby, so check which ones are active.</p>
      <table className={styles.states}>
        <thead>
          <tr>
            <th scope="col">Active</th>
            <th scope="col">Inactive</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <RuleTile rule={HOUSE_RULES[0]} on />
            </td>
            <td>
              <RuleTile rule={HOUSE_RULES[0]} on={false} />
            </td>
          </tr>
        </tbody>
      </table>
      <ul className={styles.list}>
        <li>
          <NoRulesTile />
          <span>
            <strong>No house rules</strong>
            When none is active, the lobby says so and the game runs with the base rules.
          </span>
        </li>
      </ul>
      <p>See how they can change your game:</p>
      <ul className={styles.list}>
        {HOUSE_RULES.map(rule => (
          <li key={rule.key}>
            <RuleTile rule={rule} on />
            <span>
              <strong>{rule.name}</strong>
              {rule.description}
            </span>
            {action?.(rule)}
          </li>
        ))}
      </ul>
    </div>
  );
}

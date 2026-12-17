import type { Rules } from '@lastcard/shared';
import { useState } from 'react';
import landing from '../landing/Landing.module.css';
import styles from './Setup.module.css';
import { HOUSE_RULES } from './rules';

interface Props {
  mode: 'solo' | 'room';
  initialRules: Rules;
  onConfirm: (rules: Rules) => void;
  onBack: () => void;
}

export function Setup({ mode, initialRules, onConfirm, onBack }: Props) {
  const [rules, setRules] = useState(initialRules);
  return (
    <main className={landing.landing}>
      <div className={landing.panel}>
        <h1 className={styles.setupTitle}>House rules</h1>
        <ul className={styles.rules}>
          {HOUSE_RULES.map(rule => (
            <li key={rule.key} className={styles.rule}>
              <input
                id={`rule-${rule.key}`}
                type="checkbox"
                aria-describedby={`rule-${rule.key}-description`}
                checked={rules[rule.key]}
                onChange={e => setRules({ ...rules, [rule.key]: e.target.checked })}
              />
              <span>
                <label htmlFor={`rule-${rule.key}`}>{rule.name}</label>
                <span id={`rule-${rule.key}-description`} className={styles.ruleDescription}>
                  {rule.description}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <button className="primary" onClick={() => onConfirm(rules)}>
          {mode === 'solo' ? 'Start game' : 'Create room'}
        </button>
        <button onClick={onBack}>Back</button>
      </div>
    </main>
  );
}

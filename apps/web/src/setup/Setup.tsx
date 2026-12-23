import { MAX_OPPONENTS, MIN_OPPONENTS, type Rules } from '@lastcard/shared';
import { FloatingCards } from '../landing/FloatingCards';
import { useState } from 'react';
import landing from '../landing/Landing.module.css';
import styles from './Setup.module.css';
import { LeaveButton } from '../table/LeaveButton';
import { HouseRulesHelp } from './HouseRulesHelp';
import { RuleTile } from './RuleTile';
import { HOUSE_RULES } from './rules';

interface Props {
  mode: 'solo' | 'room';
  initialRules: Rules;
  onConfirm: (rules: Rules, opponents: number) => void;
  onBack: () => void;
}

export function Setup({ mode, initialRules, onConfirm, onBack }: Props) {
  const [rules, setRules] = useState(initialRules);
  const [opponents, setOpponents] = useState(MIN_OPPONENTS);
  const [tabStop, setTabStop] = useState(0);
  return (
    <main className={landing.landing}>
      <FloatingCards />
      <LeaveButton onClick={onBack} />
      <HouseRulesHelp />
      <div className={landing.panel}>
        <h1 className={styles.setupTitle}>House rules</h1>
        <ul className={styles.rules} data-arrows>
          {HOUSE_RULES.map((rule, i) => (
            <li key={rule.key}>
              <RuleTile
                rule={rule}
                tabIndex={i === tabStop ? 0 : -1}
                onFocus={() => setTabStop(i)}
                on={rules[rule.key]}
                onToggle={() => setRules({ ...rules, [rule.key]: !rules[rule.key] })}
              />
            </li>
          ))}
        </ul>
        {mode === 'solo' && (
          <fieldset className={styles.opponents}>
            <legend>Opponents</legend>
            {Array.from({ length: MAX_OPPONENTS - MIN_OPPONENTS + 1 }, (_, i) => MIN_OPPONENTS + i).map(count => (
              <label key={count}>
                <input type="radio" name="opponents" checked={opponents === count} onChange={() => setOpponents(count)} />
                <span>{count}</span>
              </label>
            ))}
          </fieldset>
        )}
        <hr className={landing.divider} />
        <button className="primary" onClick={() => onConfirm(rules, opponents)}>
          {mode === 'solo' ? 'Start game' : 'Create room'}
        </button>
      </div>
    </main>
  );
}

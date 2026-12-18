import type { HouseRule } from './rules';
import { NO_RULES_ICON, RULE_ICONS } from './RuleIcons';
import styles from './RuleTile.module.css';

interface Props {
  rule: HouseRule;
  on: boolean;
  onToggle?: () => void;
}

export function RuleTile({ rule, on, onToggle }: Props) {
  const content = (
    <>
      {RULE_ICONS[rule.key]}
      <span>{rule.label}</span>
    </>
  );
  if (onToggle) {
    return (
      <button type="button" role="switch" aria-checked={on} aria-label={rule.name} className={styles.tile} onClick={onToggle}>
        {content}
      </button>
    );
  }
  return (
    <div className={styles.tile} data-on={on}>
      <span className={styles.hidden}>{`${rule.name}: ${on ? 'On' : 'Off'}`}</span>
      <span aria-hidden="true" className={styles.content}>
        {content}
      </span>
    </div>
  );
}

export function NoRulesTile() {
  return (
    <div className={styles.tile}>
      <span aria-hidden="true" className={styles.content}>
        {NO_RULES_ICON}
      </span>
      <span>No house rules</span>
    </div>
  );
}

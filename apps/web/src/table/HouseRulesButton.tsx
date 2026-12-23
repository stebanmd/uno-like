import type { Rules } from '@lastcard/shared';
import { useEffect, useRef, useState } from 'react';
import { RulesPage } from '../setup/RuleIcons';
import { NoRulesTile, RuleTile } from '../setup/RuleTile';
import { HOUSE_RULES } from '../setup/rules';
import styles from './HouseRulesButton.module.css';

function HouseRulesModal({ rules, onClose }: { rules: Rules; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const active = HOUSE_RULES.filter(rule => rules[rule.key]);
  return (
    <dialog ref={dialog} className={styles.modal} aria-label="House rules" onClose={onClose}>
      <header>
        <h2>House rules</h2>
        <button aria-keyshortcuts="H" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </header>
      <ul>
        {active.length === 0 && (
          <li>
            <NoRulesTile />
            <span>
              <strong>No house rules</strong>
              The game runs with the base rules.
            </span>
          </li>
        )}
        {active.map(rule => (
          <li key={rule.key}>
            <RuleTile rule={rule} on={false} />
            <span>
              <strong>{rule.name}</strong>
              {rule.description}
            </span>
          </li>
        ))}
      </ul>
    </dialog>
  );
}

export function HouseRulesIcon() {
  return (
    <span aria-hidden="true" className={styles.page}>
      <RulesPage />
    </span>
  );
}

export function HouseRulesButton({ rules }: { rules: Rules }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={styles.button} aria-label="House rules" aria-keyshortcuts="H" onClick={() => setOpen(true)}>
        <HouseRulesIcon />
      </button>
      {open && <HouseRulesModal rules={rules} onClose={() => setOpen(false)} />}
    </>
  );
}

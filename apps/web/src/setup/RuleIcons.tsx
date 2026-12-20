import type { Card as CardData, Rules } from '@lastcard/shared';
import { isValidElement, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { Card } from '../cards/Card';
import cardStyles from '../cards/Card.module.css';
import { ChallengeIcon } from '../table/ChallengeIcon';
import styles from './RuleIcons.module.css';

const draw2 = (color: 'yellow' | 'blue' | 'red' | 'green'): CardData => ({ id: 0, kind: 'draw2', color, value: null });
const wild4: CardData = { id: 0, kind: 'wild4', color: null, value: null };
const wild: CardData = { id: 0, kind: 'wild', color: null, value: null };
const green3: CardData = { id: 0, kind: 'number', color: 'green', value: 3 };
const greenSwap: CardData = { id: 0, kind: 'swap', color: 'green', value: null };
const redTwist: CardData = { id: 0, kind: 'twist', color: 'red', value: null };

const mystery = (
  <div className={cardStyles.card} data-color="chaos" aria-hidden="true">
    <span className={styles.mystery}>?</span>
  </div>
);

function Fan({ cards, tilt, step = 0 }: { cards: (CardData | ReactElement | null)[]; tilt: number; step?: number }) {
  return (
    <span className={styles.fan} style={{ '--step': `${step}px` } as CSSProperties}>
      {cards.map((card, i) => (
        <span key={i} style={{ '--angle': `${(i - (cards.length - 1) / 2) * tilt}deg`, '--i': i } as CSSProperties}>
          {isValidElement(card) ? card : <Card card={card} />}
        </span>
      ))}
    </span>
  );
}

export const RULE_ICONS: Record<keyof Rules, ReactNode> = {
  stacking: (
    <span className={`${styles.icon} ${styles.stack}`}>
      <Fan cards={[wild4, wild4]} tilt={20} step={5} />
      <Fan cards={[draw2('yellow'), draw2('green')]} tilt={32} step={-6} />
    </span>
  ),
  drawUntilMatch: (
    <span className={`${styles.icon} ${styles.table}`}>
      <span className={styles.pile}>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} style={{ '--i': i } as CSSProperties}>
            <Card card={null} />
          </span>
        ))}
      </span>
    </span>
  ),
  jumpIn: (
    <span className={`${styles.icon} ${styles.jump}`}>
      <span className={styles.landing}>
        <span>
          <Card card={green3} />
        </span>
      </span>
      <Fan cards={[wild, green3]} tilt={28} step={5} />
      <svg className={styles.leap} viewBox="0 0 96 80">
        <path d="M37 17C42 4 69 0 79 28" />
        <path className={styles.head} d="M71 27L80 38L85 24Z" />
      </svg>
    </span>
  ),
  challenge: (
    <span className={`${styles.icon} ${styles.challenge}`}>
      <ChallengeIcon />
    </span>
  ),
  swapTwist: (
    <span className={`${styles.icon} ${styles.swap}`}>
      <Fan cards={[greenSwap, redTwist]} tilt={34} step={4} />
    </span>
  ),
  chaoticCards: (
    <span className={`${styles.icon} ${styles.swap}`}>
      <Fan cards={[mystery, mystery]} tilt={34} step={4} />
    </span>
  ),
};

export function RulesPage() {
  return (
    <span className={styles.noneTable}>
      <span className={styles.sheetScene}>
        <span className={styles.sheet}>
          <h4>Rules</h4>
          {[0, 1, 2].map(row => (
            <span key={row} className={styles.sheetRow}>
              <i />
              <b />
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}

export const NO_RULES_ICON: ReactNode = (
  <span className={styles.icon}>
    <span className={styles.noneBox}>
      <RulesPage />
      <span className={styles.sign}>
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="8" />
          <path d="M6.35 17.65L17.65 6.35" />
        </svg>
      </span>
    </span>
  </span>
);

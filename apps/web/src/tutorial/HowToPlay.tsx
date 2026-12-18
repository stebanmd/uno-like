import type { Card as CardData } from '@lastcard/shared';
import { FloatingCards } from '../landing/FloatingCards';
import { useEffect, useRef, useState } from 'react';
import { Card } from '../cards/Card';
import { CatchIcon } from '../table/CatchIcon';
import { HouseRulesIcon } from '../table/HouseRulesButton';
import { LeaveButton } from '../table/LeaveButton';
import { LastCardIcon } from '../table/LastCardIcon';
import { LeaveIcon } from '../table/LeaveIcon';
import { NoRulesTile, RuleTile } from '../setup/RuleTile';
import { HOUSE_RULES } from '../setup/rules';
import { EXAMPLES, type ExampleId } from './examples';
import { card, num } from './fixtures';
import styles from './HowToPlay.module.css';

interface Special {
  card: CardData;
  title: string;
  text: string;
  example?: ExampleId;
}

const SPECIALS: Special[] = [
  { card: card('skip', 'red'), title: 'Skip', text: 'The next player loses their turn.', example: 'skip' },
  { card: card('reverse', 'red'), title: 'Reverse', text: 'Play goes the other way around.', example: 'reverse' },
  { card: card('draw2', 'red'), title: '+2', text: 'The next player draws 2 cards and loses their turn.', example: 'draw2' },
  { card: card('wild', null), title: 'Wild', text: 'Play it on anything and choose the next color.', example: 'wild' },
  { card: card('wild4', null), title: '+4', text: 'Choose the next color. The next player draws 4 cards and loses their turn.' },
];

const MATCHES = [
  { card: num('red', 3), why: 'Same color' },
  { card: num('blue', 5), why: 'Same number' },
  { card: card('wild', null), why: 'Wild fits anywhere' },
];

interface Props {
  onBack: () => void;
}

function ExampleModal({ id, onClose }: { id: ExampleId; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const { title } = EXAMPLES[id];
  return (
    <dialog ref={dialog} className={styles.modal} aria-label={`Example: ${title}`} onClose={onClose}>
      <header>
        <h2>{title}</h2>
        <button onClick={() => dialog.current?.close()}>Close</button>
      </header>
      {/* oxlint-disable-next-line react/iframe-missing-sandbox -- same-origin app needs scripts and storage */}
      <iframe sandbox="allow-scripts allow-same-origin" title={`Example: ${title}`} src={`?example=${id}`} />
    </dialog>
  );
}

export function HowToPlay({ onBack }: Props) {
  const [example, setExample] = useState<ExampleId | null>(null);
  const watch = (id: ExampleId) => (
    <button aria-label={`See an example: ${EXAMPLES[id].title}`} onClick={() => setExample(id)}>
      See it
    </button>
  );
  return (
    <main className={styles.page}>
      <FloatingCards />
      <LeaveButton onClick={onBack} stuck />
      <h1 className={styles.title}>How to play</h1>

      <section className={styles.section} aria-labelledby="goal">
        <h2 id="goal">The goal</h2>
        <p>Be the first to get rid of all your cards.</p>
      </section>

      <section className={styles.section} aria-labelledby="buttons">
        <h2 id="buttons">Buttons</h2>
        <ul className={styles.list}>
          <li>
            <span className={styles.control} aria-hidden="true">
              🔊
            </span>
            <span>
              <strong>Sound</strong>
              Top right of the table. Tap to mute or unmute the sounds and music.
            </span>
          </li>
          <li>
            <span className={styles.control} aria-hidden="true">
              <LeaveIcon />
            </span>
            <span>
              <strong>Leave</strong>
              Top left of the table. Leave the game and go back to the title screen.
            </span>
          </li>
          <li>
            <span className={styles.control} aria-hidden="true">
              <HouseRulesIcon />
            </span>
            <span>
              <strong>House rules</strong>
              Top left, next to Leave. Tap to see which house rules are active in this game. The game keeps going.
            </span>
          </li>
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="turn">
        <h2 id="turn">Your turn</h2>
        <p>Play a card that matches the top card by color, number or symbol.</p>
        <div className={styles.matches}>
          <figure>
            <Card card={num('red', 5)} />
            <figcaption>Top card</figcaption>
          </figure>
          <span aria-hidden="true">→</span>
          {MATCHES.map(match => (
            <figure key={match.why}>
              <Card card={match.card} />
              <figcaption>{match.why}</figcaption>
            </figure>
          ))}
        </div>
        <div className={styles.lastCard}>
          <span className={styles.deck}>
            <Card card={null} />
          </span>
          <p>
            No card fits? Tap the deck, the face-down cards in the middle of the table, to draw one. If it fits you can play it, or keep it.
          </p>
        </div>
        {watch('draw')}
      </section>

      <section className={styles.section} aria-labelledby="special">
        <h2 id="special">Special cards</h2>
        <ul className={styles.list}>
          {SPECIALS.map(special => (
            <li key={special.title}>
              <Card card={special.card} />
              <span>
                <strong>{special.title}</strong>
                {special.text}
              </span>
              {special.example && watch(special.example)}
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="last">
        <h2 id="last">Last card</h2>
        <div className={styles.lastCard}>
          <LastCardIcon />
          <p>
            When you are down to your last two cards, tap this button, at the bottom left of the table, before you play. Reach one card
            without calling it and anyone can tap Catch: you draw 2 cards.
          </p>
        </div>
        {watch('lastCard')}
      </section>

      <section className={styles.section} aria-labelledby="catch">
        <h2 id="catch">Catch</h2>
        <div className={`${styles.lastCard} ${styles.onTheRight}`}>
          <span className={styles.catchIcon}>
            <CatchIcon />
          </span>
          <p>
            Someone reached one card without calling Last card? Tap this button, at the bottom right of the table, before the next player
            moves. They draw 2 cards. Be quick: after the next move, it is too late.
          </p>
        </div>
        {watch('catch')}
      </section>

      <section className={styles.section} aria-labelledby="house">
        <h2 id="house">House rules</h2>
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
          <li className={styles.rule}>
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
            <li key={rule.key} className={styles.rule}>
              <RuleTile rule={rule} on />
              <span>
                <strong>{rule.name}</strong>
                {rule.description}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <button className="primary" onClick={onBack}>
        Got it
      </button>

      {example && <ExampleModal id={example} onClose={() => setExample(null)} />}
    </main>
  );
}

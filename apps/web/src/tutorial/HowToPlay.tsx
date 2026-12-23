import type { Card as CardData, Rules } from '@lastcard/shared';
import { FloatingCards } from '../landing/FloatingCards';
import { useEffect, useRef, useState } from 'react';
import { Card } from '../cards/Card';
import { CatchIcon } from '../table/CatchIcon';
import { HouseRulesIcon } from '../table/HouseRulesButton';
import { LeaveButton } from '../table/LeaveButton';
import { LastCardIcon } from '../table/LastCardIcon';
import { LeaveIcon } from '../table/LeaveIcon';
import { HouseRulesGuide } from '../setup/HouseRulesGuide';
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

const CHAOTIC: Special[] = [
  { card: card('tnt', null), title: 'TNT', text: 'Everyone, you too, draws 0 to 2 cards. It also clears any set trap.', example: 'tnt' },
  { card: card('trap', null), title: 'Trap', text: 'It waits on the draw pile. Whoever draws next takes 2 extra cards.', example: 'trap' },
  { card: card('paint', null), title: 'Paint Bucket', text: 'The color turns white: the next card can be any color.', example: 'paint' },
];

const RULE_EXAMPLES: Partial<Record<keyof Rules, ExampleId>> = {
  stacking: 'stacking',
  drawUntilMatch: 'drawUntilMatch',
  jumpIn: 'jumpIn',
  challenge: 'challenge',
  swapTwist: 'swapTwist',
};

const KEYS: [keys: string, action: string][] = [
  ['← → ↑ ↓', 'Move between your cards, Keep and Play, colors and house rules'],
  ['Enter', 'Choose what is highlighted'],
  ['Shift', 'Draw a card'],
  ['Z', 'Last card'],
  ['X', 'Challenge'],
  ['C', 'Catch'],
  ['V', 'Jump in'],
  ['H', 'Show or hide the house rules'],
  ['M', 'Mute or unmute'],
  ['Esc', 'Close, go back, or leave the game'],
  ['Ctrl', 'Show or hide the key labels on the buttons'],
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
  const cardList = (specials: Special[]) => (
    <ul className={styles.list}>
      {specials.map(special => (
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

      <section className={styles.section} aria-labelledby="keyboard">
        <h2 id="keyboard">Keyboard</h2>
        <dl className={styles.keys}>
          {KEYS.map(([keys, action]) => (
            <div key={keys}>
              <dt>
                <kbd>{keys}</kbd>
              </dt>
              <dd>{action}</dd>
            </div>
          ))}
        </dl>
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
        {cardList(SPECIALS)}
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
        <HouseRulesGuide action={rule => RULE_EXAMPLES[rule.key] && watch(RULE_EXAMPLES[rule.key]!)} />
      </section>

      <section className={styles.section} aria-labelledby="chaotic">
        <h2 id="chaotic">Chaotic Cards</h2>
        <p>Only with the Chaotic Cards house rule. They play on any card and do not stay on the discard pile.</p>
        {cardList(CHAOTIC)}
      </section>

      <button className="primary" onClick={onBack}>
        Got it
      </button>

      {example && <ExampleModal id={example} onClose={() => setExample(null)} />}
    </main>
  );
}

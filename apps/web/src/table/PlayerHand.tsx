import type { Card as CardData, GameView } from '@lastcard/shared';
import { useRef, type ReactNode, type Ref } from 'react';
import { Card } from '../cards/Card';
import { cardLabel } from '../cards/cardLabel';
import { preselect } from '../keyboard/preselect';
import { Hand } from './Hand';
import styles from './PlayerHand.module.css';

interface DrawnCardProps {
  card: CardData;
  drawsAgain: boolean;
  onKeep: () => void;
  onPlay: (card: CardData, from: DOMRect) => void;
}

function DrawnCard({ card, drawsAgain, onKeep, onPlay }: DrawnCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const label = cardLabel(card);
  return (
    <div className={styles.drawn} data-arrows="cross">
      <button aria-label={drawsAgain ? `Keep ${label} and draw again` : `Keep ${label}`} onClick={onKeep}>
        {drawsAgain ? 'Keep & draw again' : 'Keep'}
      </button>
      <div ref={cardRef} className={styles.drawnCard}>
        <Card card={card} />
      </div>
      <button
        ref={preselect}
        className="primary"
        aria-label={`Play ${label}`}
        onClick={() => onPlay(card, cardRef.current!.getBoundingClientRect())}
      >
        Play
      </button>
    </div>
  );
}

interface Props {
  view: GameView;
  myTurn: boolean;
  turnText: string;
  timer?: ReactNode;
  onPlay: (card: CardData, from: DOMRect) => void;
  onKeep: () => void;
  actionsRef?: Ref<HTMLDivElement>;
  handRef?: Ref<HTMLDivElement>;
}

export function PlayerHand({ view, myTurn, turnText, timer, onPlay, onKeep, actionsRef, handRef }: Props) {
  const drawn = myTurn ? view.hand.find(card => card.id === view.drawnCardId) : undefined;
  const count = view.hand.length;
  return (
    <>
      <div className={styles.turnLine}>
        <span>{turnText}</span>
        <span className={styles.count}>
          {count} {count === 1 ? 'card' : 'cards'}
        </span>
      </div>
      <div className={styles.timer}>{timer}</div>
      <div ref={actionsRef} className={styles.actions}>
        {drawn && <DrawnCard card={drawn} drawsAgain={!view.canPass} onKeep={onKeep} onPlay={onPlay} />}
      </div>
      <Hand ref={handRef} view={{ ...view, hand: view.hand.filter(card => card !== drawn) }} myTurn={myTurn} onPlay={onPlay} />
    </>
  );
}
